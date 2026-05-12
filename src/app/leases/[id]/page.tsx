'use client'

import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FileText, Calendar, AlertTriangle, CheckCircle2, ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'

interface Lease {
  id: string
  file_name: string
  summary: string
  created_at: string
  red_flags: string[]
  key_dates: { date: string; description: string }[]
  expiry_date?: string
}

export default function LeaseDetails() {
  const { id } = useParams()
  const [lease, setLease] = useState<Lease | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (id) fetchLease()
  }, [id])

  const fetchLease = async () => {
    try {
      const { data, error } = await supabase
        .from('leases')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      setLease(data)
    } catch (error) {
      console.error('Error fetching lease:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="max-w-4xl mx-auto p-6 animate-pulse">Loading...</div>
  if (!lease) return <div className="max-w-4xl mx-auto p-6">Lease not found.</div>

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <Link
        href="/dashboard"
        className="text-sm font-medium text-muted-foreground hover:text-primary inline-flex items-center gap-1 mb-4 transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      <div className="flex items-center justify-between border-b pb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-xl">
            <FileText className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{lease.file_name}</h1>
            <p className="text-muted-foreground">
              Analyzed on {new Date(lease.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        <section className="bg-card border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <h2 className="text-xl font-bold">Summary</h2>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            {lease.summary}
          </p>
        </section>

        <section className="bg-card border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            <h2 className="text-xl font-bold">Red Flags</h2>
          </div>
          <ul className="list-disc list-inside space-y-3 text-muted-foreground">
            {lease.red_flags.map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
        </section>

        <section className="bg-card border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4 text-blue-600">
            <Calendar className="w-5 h-5" />
            <h2 className="text-xl font-bold">Key Dates</h2>
          </div>
          <div className="grid gap-4">
            {lease.key_dates.map((item, i) => (
              <div key={i} className="flex items-center gap-4 bg-muted/50 p-4 rounded-lg border">
                <div className="font-mono font-bold text-primary min-w-[120px]">
                  {item.date}
                </div>
                <div className="text-sm">
                  {item.description}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
