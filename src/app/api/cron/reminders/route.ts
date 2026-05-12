import { NextResponse } from 'next/server';
import { getServiceRoleClient } from '@/lib/supabase-admin';
import { resend } from '@/lib/resend';

export async function GET(request: Request) {
  // Add a simple secret check to prevent unauthorized calls
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');

  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = getServiceRoleClient();
  const now = new Date();
  
  const intervals = [60, 30, 7];
  const results = [];

  for (const days of intervals) {
    const targetDate = new Date();
    targetDate.setDate(now.getDate() + days);
    const dateString = targetDate.toISOString().split('T')[0];

    // Fetch leases expiring on the target date where this reminder hasn't been sent
    const { data: leases, error } = await supabase
      .from('leases')
      .select('*, user_id')
      .eq('expiry_date', dateString);

    if (error) {
      console.error(`Error fetching leases for ${days} days:`, error);
      continue;
    }

    for (const lease of leases) {
      // Check if reminder was already sent
      if (lease.reminders_sent && lease.reminders_sent[days.toString()]) {
        continue;
      }

      // Fetch user email from auth.users (requires service role)
      const { data: userData, error: userError } = await supabase.auth.admin.getUserById(lease.user_id);
      
      if (userError || !userData.user) {
        console.error(`Error fetching user ${lease.user_id}:`, userError);
        continue;
      }

      const userEmail = userData.user.email;
      if (!userEmail) continue;

      try {
        await resend.emails.send({
          from: 'RentGuard <reminders@rentguard.ai>',
          to: userEmail,
          subject: `Lease Expiry Reminder: ${lease.file_name}`,
          html: `
            <h1>Lease Expiry Reminder</h1>
            <p>Your lease for <strong>${lease.file_name}</strong> is set to expire in <strong>${days} days</strong> (${lease.expiry_date}).</p>
            <p>Please log in to your RentGuard dashboard to review the details and take necessary actions.</p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard">Go to Dashboard</a>
          `,
        });

        // Update reminders_sent
        const updatedReminders = {
          ...(lease.reminders_sent || { "60": false, "30": false, "7": false }),
          [days.toString()]: true,
        };

        await supabase
          .from('leases')
          .update({ reminders_sent: updatedReminders })
          .eq('id', lease.id);

        results.push({ leaseId: lease.id, days, status: 'sent' });
      } catch (sendError) {
        console.error(`Error sending email for lease ${lease.id}:`, sendError);
        results.push({ leaseId: lease.id, days, status: 'failed', error: sendError });
      }
    }
  }

  return NextResponse.json({ processed: results.length, details: results });
}
