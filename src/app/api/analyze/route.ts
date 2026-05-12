import { NextRequest, NextResponse } from 'next/server'
import { anthropic } from '@/lib/anthropic'
import pdf from 'pdf-parse'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const pdfData = await pdf(buffer)
    const text = pdfData.text

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: 'Could not extract text from PDF' }, { status: 400 })
    }

    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20240620',
      max_tokens: 2000,
      system: 'You are an expert legal assistant specializing in residential and commercial leases. Your task is to analyze lease agreements and provide a clear, simple summary, identify potential red flags for the landlord or tenant, and extract key dates.',
      messages: [
        {
          role: 'user',
          content: `Analyze the following lease text and provide a response in JSON format with the following keys:
          - "summary": A brief, simple English summary of the lease.
          - "redFlags": An array of potential risks or unfair clauses.
          - "keyDates": An array of objects with "date" (string) and "description" (string) keys for important deadlines (expiry, notice periods, rent increases, etc.).
          - "expiryDate": The final expiry date of the lease in YYYY-MM-DD format, if found.

          Lease text:
          ${text.substring(0, 50000)}` // Claude has a large window but let's be safe for now
        }
      ],
    })

    const messageContent = response.content[0]
    if (messageContent.type !== 'text') {
      throw new Error('Unexpected response from Claude')
    }

    // Extract JSON from the response (Claude might include conversational filler)
    const jsonMatch = messageContent.text.match(/\{[\s\S]*\}/)
    const analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null

    if (!analysis) {
      throw new Error('Could not parse analysis from Claude response')
    }

    return NextResponse.json({ analysis })
  } catch (error: any) {
    console.error('Analysis error:', error)
    return NextResponse.json({ error: error.message || 'Failed to analyze lease' }, { status: 500 })
  }
}
