import { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

const LLM_API_URL = 'https://apps.abacus.ai/v1/chat/completions'
const MODEL = 'gpt-5.4-mini'

interface FreelancerProfile {
  freelancer_name?: string
  specialization?: string
  years_experience?: number
  portfolio_examples?: string[]
  tone?: string
  minimum_price?: number
  maximum_price?: number
  preferred_timeline?: string
}

interface ParsedJob {
  title?: string
  project_type?: string
  budget_type?: string
  budget_amount?: number | null
  timeline?: string
  deliverables?: string[]
  must_have?: string[]
  nice_to_have?: string[]
  platform?: string
  source_platform?: string
}

function chooseMilestoneCount(budgetAmount: number | null | undefined, deliverablesCount: number): number {
  if (budgetAmount && budgetAmount > 2000) return 3
  if (deliverablesCount >= 8) return 3
  if (budgetAmount && budgetAmount >= 500) return 2
  if (deliverablesCount >= 4) return 2
  return 1
}

function splitBudget(total: number, count: number): number[] {
  if (count === 1) return [total]
  if (count === 2) {
    const first = Math.round(total * 0.4)
    return [first, total - first]
  }
  const first = Math.round(total * 0.3)
  const second = Math.round(total * 0.5)
  const third = total - first - second
  return [first, second, third]
}

function computeDueDates(count: number): string[] {
  const now = new Date()
  const offsets = [7, 21, 28]
  return offsets.slice(0, count).map((days: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    return d.toISOString().split('T')[0] ?? ''
  })
}

async function callLLMStreaming(
  messages: any[],
  responseFormat: any,
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  statusLabel: string
): Promise<string> {
  const apiKey = process.env.ABACUSAI_API_KEY
  if (!apiKey) throw new Error('ABACUSAI_API_KEY is not configured')

  const response = await fetch(LLM_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
      stream: true,
      max_tokens: 3000,
      response_format: responseFormat,
    }),
  })

  if (!response?.ok) {
    const errText = await response?.text?.() ?? 'LLM API request failed'
    throw new Error(`LLM API error (${response?.status}): ${errText}`)
  }

  const reader = response?.body?.getReader()
  if (!reader) throw new Error('No response stream from LLM API')

  const decoder = new TextDecoder()
  let buffer = ''
  let partialRead = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    partialRead += decoder.decode(value, { stream: true })
    let lines = partialRead.split('\n')
    partialRead = lines?.pop?.() ?? ''

    for (const line of (lines ?? [])) {
      if (line?.startsWith?.('data: ')) {
        const data = line.slice(6)
        if (data === '[DONE]') {
          return buffer
        }
        try {
          const parsed = JSON.parse(data)
          buffer += parsed?.choices?.[0]?.delta?.content ?? ''
          const progressData = JSON.stringify({ status: statusLabel, message: 'Processing' })
          controller.enqueue(encoder.encode(`data: ${progressData}\n\n`))
        } catch (e: any) {
          // Skip invalid JSON chunks
        }
      }
    }
  }

  return buffer
}

export async function POST(request: NextRequest) {
  let requestBody: any
  try {
    requestBody = await request?.json()
  } catch (e: any) {
    return new Response('Invalid request body', { status: 400 })
  }

  const jobPostText: string = requestBody?.job_post_text ?? ''
  const profile: FreelancerProfile = requestBody?.freelancer_profile ?? {}

  if (!jobPostText?.trim?.()) {
    return new Response('Job post text is required', { status: 400 })
  }

  const stream = new ReadableStream({
    async start(controller: ReadableStreamDefaultController) {
      const encoder = new TextEncoder()

      try {
        // ========== STAGE 1: Parse Job Post ==========
        const parseMessages = [
          {
            role: 'system',
            content: `You are an expert Upwork job post analyzer. Extract structured information from job posts accurately. If a field is not mentioned, use null. For budget_amount, extract the numeric value only. For deliverables, list each concrete task or output. Respond with raw JSON only. Do not include code blocks, markdown, or any other formatting.

Please respond in JSON format with the following structure:
{
  "title": "Job title",
  "project_type": "website redesign / app development / etc",
  "budget_type": "fixed-price or hourly",
  "budget_amount": 1500,
  "timeline": "2-4 weeks",
  "deliverables": ["deliverable 1", "deliverable 2"],
  "must_have": ["required skill 1"],
  "nice_to_have": ["optional skill 1"],
  "platform": "Squarespace / WordPress / etc",
  "source_platform": "platform being migrated from or null"
}`
          },
          {
            role: 'user',
            content: `Extract structured information from this Upwork job post:\n\n${jobPostText}`
          }
        ]

        const parseResult = await callLLMStreaming(
          parseMessages,
          { type: 'json_object' },
          controller,
          encoder,
          'parsing'
        )

        let parsedJob: ParsedJob = {}
        try {
          parsedJob = JSON.parse(parseResult ?? '{}')
        } catch (e: any) {
          console.error('Failed to parse Stage 1 result:', e)
          parsedJob = {}
        }

        // ========== MILESTONE CALCULATIONS (code, not LLM) ==========
        const deliverablesCount = parsedJob?.deliverables?.length ?? 0
        const jobBudget = parsedJob?.budget_amount ?? null

        // Determine total budget
        const minPrice = profile?.minimum_price ?? 500
        const maxPrice = profile?.maximum_price ?? 3000
        let recommendedTotal: number

        if (jobBudget && jobBudget > 0) {
          recommendedTotal = Math.max(minPrice, Math.min(jobBudget, maxPrice))
        } else {
          recommendedTotal = Math.round((minPrice + maxPrice) / 2)
        }

        const milestoneCount = chooseMilestoneCount(recommendedTotal, deliverablesCount)
        const amounts = splitBudget(recommendedTotal, milestoneCount)
        const dueDates = computeDueDates(milestoneCount)

        // ========== STAGE 2: Generate Proposal ==========
        const portfolioStr = (profile?.portfolio_examples ?? [])?.filter?.((l: string) => l?.trim?.())?.join?.(', ') ?? ''
        
        const generateMessages = [
          {
            role: 'system',
            content: `You are an expert Upwork proposal assistant. Generate high-converting, personalized proposal content. Follow the freelancer's tone preference exactly. Be specific to the job—no generic filler.

Rules:
- Keep cover letter under 250 words
- Be specific and personalized to the job post
- Don't make up experience the freelancer hasn't mentioned
- Use the freelancer's tone preference: ${profile?.tone ?? 'Professional & Concise'}
- Milestone descriptions should be deliverable-focused
- Cover letter formula: Hook (show understanding) → Relevance (why you fit) → Approach (how you'll do it) → Timeline + budget mention → CTA

Respond with raw JSON only. Do not include code blocks, markdown, or any other formatting.

Please respond in JSON format with the following structure:
{
  "cover_letter": "The full cover letter text",
  "milestone_descriptions": ["Description for milestone 1", "Description for milestone 2"],
  "attachments_suggestion": ["Suggestion 1", "Suggestion 2"],
  "pricing_note": "Brief explanation of the pricing"
}`
          },
          {
            role: 'user',
            content: `Generate an Upwork proposal based on:

## Parsed Job Post
${JSON.stringify(parsedJob, null, 2)}

## Freelancer Profile
- Name: ${profile?.freelancer_name || 'Not specified'}
- Specialization: ${profile?.specialization || 'General freelancer'}
- Years of experience: ${profile?.years_experience ?? 3}
- Portfolio: ${portfolioStr || 'Not provided'}
- Tone: ${profile?.tone ?? 'Professional & Concise'}

## Pre-calculated Milestones (use these exact amounts and dates)
- Number of milestones: ${milestoneCount}
- Total budget: $${recommendedTotal}
${amounts.map((amt: number, i: number) => `- Milestone ${i + 1}: $${amt}, due ${dueDates?.[i] ?? 'TBD'}`).join('\n')}

## Preferred Timeline
${profile?.preferred_timeline ?? '2-3 weeks'}

Generate ${milestoneCount} milestone description(s) to match the amounts and dates above.`
          }
        ]

        const generateResult = await callLLMStreaming(
          generateMessages,
          { type: 'json_object' },
          controller,
          encoder,
          'generating'
        )

        let generated: any = {}
        try {
          generated = JSON.parse(generateResult ?? '{}')
        } catch (e: any) {
          console.error('Failed to parse Stage 2 result:', e)
          generated = {}
        }

        // ========== COMBINE RESULTS ==========
        const milestoneDescriptions: string[] = generated?.milestone_descriptions ?? []
        const milestones = amounts.map((amt: number, i: number) => ({
          description: milestoneDescriptions?.[i] ?? `Milestone ${i + 1}`,
          due_date: dueDates?.[i] ?? '',
          amount: amt,
        }))

        const finalResult = {
          cover_letter: generated?.cover_letter ?? 'Could not generate cover letter',
          milestones,
          attachments_suggestion: generated?.attachments_suggestion ?? [],
          pricing_note: generated?.pricing_note ?? '',
          recommended_total: recommendedTotal,
          estimated_timeline: profile?.preferred_timeline ?? parsedJob?.timeline ?? '2-3 weeks',
        }

        const completedData = JSON.stringify({ status: 'completed', result: finalResult })
        controller.enqueue(encoder.encode(`data: ${completedData}\n\n`))

      } catch (error: any) {
        console.error('Pipeline error:', error)
        const errorData = JSON.stringify({
          status: 'error',
          message: error?.message ?? 'An unexpected error occurred during generation',
        })
        controller.enqueue(encoder.encode(`data: ${errorData}\n\n`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
