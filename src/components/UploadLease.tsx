'use client'

import React, { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, Loader2, AlertCircle, CheckCircle2, LayoutDashboard } from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'

interface LeaseAnalysis {
  summary: string
  redFlags: string[]
  keyDates: {
    date: string
    description: string
  }[]
  expiryDate?: string
}

export default function UploadLease() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysis, setAnalysis] = useState<LeaseAnalysis | null>(null)
  const [saved, setSaved] = useState(false)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    checkSubscription()
  }, [])

  const checkSubscription = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profile) {
      const isActive = profile.subscription_status === 'active'
      const isTrial = new Date(profile.trial_end_date) > new Date()
      setIsExpired(!isActive && !isTrial)
    }
  }

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0])
      setError(null)
      setAnalysis(null)
      setSaved(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    multiple: false,
  })

  const handleUpload = async () => {
    if (!file) return
    
    if (isExpired) {
      setError('Your trial has expired. Please subscribe to continue.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to analyze lease')
      }

      const data = await response.json()
      setAnalysis(data.analysis)

      // Try to save to Supabase if user is logged in
      const { data: { session } } = await supabase.auth.getSession()
      
      if (session) {
        const { error: saveError } = await supabase.from('leases').insert({
          user_id: session.user.id,
          file_name: file.name,
          summary: data.analysis.summary,
          red_flags: data.analysis.redFlags,
          key_dates: data.analysis.keyDates,
          expiry_date: data.analysis.expiryDate,
        })

        if (!saveError) {
          setSaved(true)
        } else {
          console.error('Error saving lease:', saveError)
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during analysis')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Upload Your Lease</h1>
        <p className="text-muted-foreground">
          Drop your lease PDF here and our AI will analyze it for you.
        </p>
      </div>

      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors",
          isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50",
          file ? "border-green-500/50 bg-green-50/50" : ""
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          {file ? (
            <FileText className="w-12 h-12 text-green-500" />
          ) : (
            <Upload className="w-12 h-12 text-muted-foreground" />
          )}
          <div className="space-y-1">
            <p className="font-medium text-lg">
              {file ? file.name : "Click to upload or drag and drop"}
            </p>
            <p className="text-sm text-muted-foreground">
              PDF files only (max 10MB)
            </p>
          </div>
        </div>
      </div>

      {file && !analysis && !loading && (
        <div className="flex justify-center">
          <button
            onClick={handleUpload}
            className="bg-primary text-primary-foreground px-8 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
          >
            Analyze Lease
          </button>
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-4 py-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground animate-pulse">Analyzing your lease with Claude AI...</p>
        </div>
      )}

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive p-4 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 mt-0.5" />
          <div>
            <p className="font-semibold">Error</p>
            <p className="text-sm">{error}</p>
          </div>
        </div>
      )}

      {analysis && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-card border rounded-xl p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="text-xl font-bold text-foreground">Analysis Complete</h2>
              </div>
              {saved && (
                <Link
                  href="/dashboard"
                  className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  View in Dashboard
                </Link>
              )}
            </div>
            
            <div className="space-y-4">
              <section>
                <h3 className="font-semibold text-lg border-b pb-2 mb-3">Summary</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {analysis.summary}
                </p>
              </section>

              <section>
                <h3 className="font-semibold text-lg border-b pb-2 mb-3 text-red-600">Red Flags</h3>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  {analysis.redFlags.map((flag, i) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </section>

              <section>
                <h3 className="font-semibold text-lg border-b pb-2 mb-3">Key Dates</h3>
                <div className="grid gap-3">
                  {analysis.keyDates.map((item, i) => (
                    <div key={i} className="flex items-center gap-4 bg-muted/50 p-3 rounded-lg border">
                      <div className="font-mono font-bold text-primary min-w-[100px]">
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
        </div>
      )}
    </div>
  )
}
