'use client'

import React, { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { FileText, Plus, Calendar, AlertTriangle, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import SubscriptionBanner from '@/components/SubscriptionBanner'

interface Lease {
  id: string
  file_name: string
  summary: string
  created_at: string
  red_flags: string[]
  key_dates: { date: string; description: string }[]
  expiry_date?: string
}

export default function Dashboard() {
  const [leases, setLeases] = useState<Lease[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLeases()
  }, [])

  const fetchLeases = async () => {
    try {
      const { data, error } = await supabase
        .from('leases')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setLeases(data || [])
    } catch (error) {
      console.error('Error fetching leases:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Leases</h1>
          <p className="text-muted-foreground">
            Manage and view your analyzed lease agreements.
          </p>
        </div>
        <Link
          href="/"
          className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Upload New Lease
        </Link>
      </div>

      <SubscriptionBanner />

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : leases.length === 0 ? (
        <div className="text-center py-20 bg-muted/30 rounded-2xl border-2 border-dashed">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold">No leases found</h2>
          <p className="text-muted-foreground mb-6">
            You haven't uploaded any leases yet.
          </p>
          <Link
            href="/"
            className="text-primary font-medium hover:underline inline-flex items-center gap-1"
          >
            Upload your first lease <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {leases.map((lease) => (
            <div
              key={lease.id}
              className="group bg-card border rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileText className="w-6 h-6 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(lease.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-lg truncate" title={lease.file_name}>
                    {lease.file_name}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {lease.summary}
                  </p>
                </div>
                <div className="flex gap-4 text-sm">
                  <div className="flex items-center gap-1 text-red-600">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{lease.red_flags.length}</span>
                  </div>
                  <div className="flex items-center gap-1 text-blue-600">
                    <Calendar className="w-4 h-4" />
                    <span>{lease.key_dates.length}</span>
                  </div>
                </div>
              </div>
              <Link
                href={`/leases/${lease.id}`}
                className="mt-6 flex items-center justify-center w-full py-2 border rounded-lg group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary transition-colors font-medium text-sm"
              >
                View Details
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
