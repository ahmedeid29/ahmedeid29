'use client'

import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { AlertCircle, CreditCard } from 'lucide-react'

export default function SubscriptionBanner() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error) throw error
      setProfile(data)
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      setLoading(false)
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

  const handleManage = async () => {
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

  if (loading || !profile) return null

  const isTrialing = profile.subscription_status === 'trialing'
  const isActive = profile.subscription_status === 'active'
  const isExpired = !isActive && new Date(profile.trial_end_date) < new Date()

  if (isActive) return null

  return (
    <div className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${isExpired ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'}`}>
      <div className="flex items-center gap-3">
        <AlertCircle className={`w-5 h-5 ${isExpired ? 'text-red-600' : 'text-blue-600'}`} />
        <div>
          <p className={`font-semibold ${isExpired ? 'text-red-900' : 'text-blue-900'}`}>
            {isExpired ? 'Trial Expired' : 'You are on a free trial'}
          </p>
          <p className={`text-sm ${isExpired ? 'text-red-700' : 'text-blue-700'}`}>
            {isExpired 
              ? 'Your trial has ended. Please subscribe to continue using RentGuard.' 
              : `Your trial ends on ${new Date(profile.trial_end_date).toLocaleDateString()}. Subscribe now for $29/month.`}
          </p>
        </div>
      </div>
      <button
        onClick={profile.subscription_id ? handleManage : handleSubscribe}
        className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
          isExpired 
            ? 'bg-red-600 text-white hover:bg-red-700' 
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
      >
        {profile.subscription_id ? 'Manage Subscription' : 'Subscribe Now'}
      </button>
    </div>
  )
}
