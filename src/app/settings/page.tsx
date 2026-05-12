'use client'

import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { User, CreditCard, Settings as SettingsIcon, LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    fetchUserData()
  }, [])

  const fetchUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error) throw error
      setProfile(profile)
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleManageSubscription = async () => {
    try {
      const response = await fetch('/api/stripe/portal', {
        method: 'POST',
      })
      const { url, error } = await response.json()
      if (error) throw new Error(error)
      window.location.href = url
    } catch (error: any) {
      alert(error.message)
    }
  }

  const handleSubscribe = async () => {
    try {
      const response = await fetch('/api/stripe/checkout', {
        method: 'POST',
      })
      const { url, error } = await response.json()
      if (error) throw new Error(error)
      window.location.href = url
    } catch (error: any) {
      alert(error.message)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) return <div className="max-w-4xl mx-auto p-6 animate-pulse">Loading...</div>

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account and subscription.</p>
      </div>

      <div className="grid gap-8">
        <section className="bg-card border rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b pb-4">
            <User className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold">Profile</h2>
          </div>
          <div className="grid gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Email Address</label>
              <p className="text-lg font-medium">{user?.email}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">User ID</label>
              <p className="text-sm font-mono text-muted-foreground truncate">{user?.id}</p>
            </div>
          </div>
        </section>

        <section className="bg-card border rounded-xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b pb-4">
            <CreditCard className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-semibold">Subscription</h2>
          </div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="text-lg font-medium capitalize">
                Status: <span className={profile?.subscription_status === 'active' ? 'text-green-600' : 'text-blue-600'}>
                  {profile?.subscription_status}
                </span>
              </p>
              {profile?.subscription_status === 'trialing' && (
                <p className="text-sm text-muted-foreground">
                  Your trial ends on {new Date(profile.trial_end_date).toLocaleDateString()}
                </p>
              )}
              {profile?.subscription_status === 'active' && (
                <p className="text-sm text-muted-foreground">
                  Thank you for being a subscriber!
                </p>
              )}
            </div>
            <button
              onClick={profile?.subscription_id ? handleManageSubscription : handleSubscribe}
              className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              {profile?.subscription_id ? 'Manage Billing' : 'Subscribe Now'}
            </button>
          </div>
        </section>

        <section className="pt-4">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-red-600 font-medium hover:underline"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </section>
      </div>
    </div>
  )
}
