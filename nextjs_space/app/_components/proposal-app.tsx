'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Loader2 } from 'lucide-react'
import InputForm, { type FreelancerProfile } from './input-form'
import ResultsPanel, { type ProposalResult } from './results-panel'
import Header from './header'

const PROFILE_STORAGE_KEY = 'upwork_proposal_profile'

export default function ProposalApp() {
  const [result, setResult] = useState<ProposalResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [savedProfile, setSavedProfile] = useState<FreelancerProfile | null>(null)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(PROFILE_STORAGE_KEY)
      if (stored) {
        setSavedProfile(JSON.parse(stored))
      }
    } catch (e: any) {
      console.error('Failed to load profile from localStorage:', e)
    }
  }, [])

  const saveProfile = useCallback((profile: FreelancerProfile) => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
      setSavedProfile(profile)
    } catch (e: any) {
      console.error('Failed to save profile:', e)
    }
  }, [])

  const handleGenerate = useCallback(async (jobPostText: string, profile: FreelancerProfile) => {
    setIsLoading(true)
    setProgress(0)
    setStage('Analyzing job post...')
    setError(null)
    setResult(null)
    saveProfile(profile)

    try {
      const response = await fetch('/api/generate-proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_post_text: jobPostText, freelancer_profile: profile }),
      })

      if (!response?.ok) {
        const errText = await response?.text?.() ?? 'Request failed'
        throw new Error(errText)
      }

      const reader = response?.body?.getReader()
      if (!reader) throw new Error('No response stream')

      const decoder = new TextDecoder()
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
            if (data === '[DONE]') return
            try {
              const parsed = JSON.parse(data)
              if (parsed?.status === 'parsing') {
                setStage('Extracting job structure...')
                setProgress((prev: number) => Math.min(prev + 3, 40))
              } else if (parsed?.status === 'generating') {
                setStage('Generating proposal...')
                setProgress((prev: number) => Math.min(prev + 2, 90))
              } else if (parsed?.status === 'processing') {
                setProgress((prev: number) => Math.min(prev + 1, 95))
              } else if (parsed?.status === 'completed') {
                setProgress(100)
                setStage('Done!')
                setResult(parsed?.result ?? null)
                setIsLoading(false)
                setTimeout(() => {
                  resultsRef?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
                }, 200)
                return
              } else if (parsed?.status === 'error') {
                throw new Error(parsed?.message ?? 'Generation failed')
              }
            } catch (parseErr: any) {
              if (parseErr?.message && !parseErr.message.includes('JSON')) {
                throw parseErr
              }
            }
          }
        }
      }
    } catch (err: any) {
      console.error('Generation error:', err)
      setError(err?.message ?? 'An unexpected error occurred')
      setIsLoading(false)
    }
  }, [saveProfile])

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-foreground">
            Upwork <span className="text-primary">Proposal</span> Assistant
          </h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base max-w-xl mx-auto">
            Paste a job post, configure your profile, and get a tailored cover letter with milestones in seconds.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <InputForm
              onGenerate={handleGenerate}
              isLoading={isLoading}
              savedProfile={savedProfile}
            />
          </motion.div>

          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <AnimatePresence mode="wait">
              {isLoading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-card rounded-lg shadow-md p-8 flex flex-col items-center justify-center min-h-[300px]"
                >
                  <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
                  <p className="text-foreground font-medium mb-2">{stage}</p>
                  <div className="w-64 h-2 bg-muted rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary rounded-full"
                      initial={{ width: '0%' }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-muted-foreground text-sm mt-2">{progress}%</p>
                </motion.div>
              ) : error ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-card rounded-lg shadow-md p-8 text-center min-h-[300px] flex flex-col items-center justify-center"
                >
                  <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                    <span className="text-destructive text-xl">!</span>
                  </div>
                  <p className="text-destructive font-medium mb-1">Generation Failed</p>
                  <p className="text-muted-foreground text-sm max-w-md">{error}</p>
                </motion.div>
              ) : result ? (
                <motion.div
                  key="results"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <ResultsPanel result={result} />
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-card rounded-lg shadow-md p-8 flex flex-col items-center justify-center min-h-[300px] text-center"
                >
                  <Sparkles className="w-12 h-12 text-primary/30 mb-4" />
                  <p className="text-muted-foreground font-medium">Your proposal will appear here</p>
                  <p className="text-muted-foreground/70 text-sm mt-1">Paste a job post and click Generate</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>
    </div>
  )
}
