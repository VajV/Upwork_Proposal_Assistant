'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { FileText, Target, Paperclip, DollarSign, Copy, Check, Calendar, Hash } from 'lucide-react'
import { toast } from 'sonner'

export interface Milestone {
  description: string
  due_date: string
  amount: number
}

export interface ProposalResult {
  cover_letter: string
  milestones: Milestone[]
  attachments_suggestion: string[]
  pricing_note: string
  recommended_total: number
  estimated_timeline: string
}

interface ResultsPanelProps {
  result: ProposalResult
}

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator?.clipboard?.writeText?.(text ?? '')
      setCopied(true)
      toast.success(label ? `${label} copied!` : 'Copied!')
      setTimeout(() => setCopied(false), 2000)
    } catch (e: any) {
      console.error('Copy failed:', e)
      toast.error('Failed to copy')
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
    >
      {copied ? <Check className="w-3 h-3 text-primary" /> : <Copy className="w-3 h-3" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
}

export default function ResultsPanel({ result }: ResultsPanelProps) {
  const safeResult = result ?? ({} as ProposalResult)
  const milestones = safeResult?.milestones ?? []
  const attachments = safeResult?.attachments_suggestion ?? []

  return (
    <div className="space-y-4">
      {/* Cover Letter */}
      <motion.div
        custom={0}
        initial="hidden"
        animate="visible"
        variants={itemVariants}
        className="bg-card rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            <h3 className="font-medium text-sm text-foreground">Cover Letter</h3>
          </div>
          <CopyButton text={safeResult?.cover_letter ?? ''} label="Cover letter" />
        </div>
        <div className="p-4">
          <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
            {safeResult?.cover_letter ?? 'No cover letter generated'}
          </p>
        </div>
      </motion.div>

      {/* Milestones */}
      <motion.div
        custom={1}
        initial="hidden"
        animate="visible"
        variants={itemVariants}
        className="bg-card rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
      >
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-blue-500/10 flex items-center justify-center">
              <Target className="w-4 h-4 text-blue-600" />
            </div>
            <h3 className="font-medium text-sm text-foreground">Milestones ({milestones?.length ?? 0})</h3>
          </div>
          <CopyButton
            text={milestones?.map?.((m: Milestone, i: number) => `Milestone ${i + 1}: ${m?.description ?? ''} | Due: ${m?.due_date ?? ''} | $${m?.amount ?? 0}`)?.join?.('\n') ?? ''}
            label="All milestones"
          />
        </div>
        <div className="divide-y divide-border">
          {milestones?.map?.((ms: Milestone, i: number) => (
            <div key={i} className="p-4 hover:bg-muted/20 transition-colors">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                      {i + 1}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">Milestone {i + 1}</span>
                  </div>
                  <p className="text-sm text-foreground mb-2">{ms?.description ?? 'No description'}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {ms?.due_date ?? 'TBD'}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-foreground">
                      <DollarSign className="w-3 h-3" />
                      ${ms?.amount ?? 0}
                    </span>
                  </div>
                </div>
                <CopyButton
                  text={`${ms?.description ?? ''}\nDue: ${ms?.due_date ?? ''}\nAmount: $${ms?.amount ?? 0}`}
                  label={`Milestone ${i + 1}`}
                />
              </div>
            </div>
          )) ?? null}
        </div>
      </motion.div>

      {/* Attachments */}
      {(attachments?.length ?? 0) > 0 && (
        <motion.div
          custom={2}
          initial="hidden"
          animate="visible"
          variants={itemVariants}
          className="bg-card rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
        >
          <div className="p-4 border-b border-border flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-amber-500/10 flex items-center justify-center">
              <Paperclip className="w-4 h-4 text-amber-600" />
            </div>
            <h3 className="font-medium text-sm text-foreground">Suggested Attachments</h3>
          </div>
          <div className="p-4">
            <ul className="space-y-2">
              {attachments?.map?.((att: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-sm text-foreground/90">
                  <span className="text-primary mt-0.5">•</span>
                  {att ?? ''}
                </li>
              )) ?? null}
            </ul>
          </div>
        </motion.div>
      )}

      {/* Notes / Summary */}
      <motion.div
        custom={3}
        initial="hidden"
        animate="visible"
        variants={itemVariants}
        className="bg-card rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
      >
        <div className="p-4 border-b border-border flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-purple-500/10 flex items-center justify-center">
            <Hash className="w-4 h-4 text-purple-600" />
          </div>
          <h3 className="font-medium text-sm text-foreground">Summary</h3>
        </div>
        <div className="p-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/40 rounded-md p-3">
              <p className="text-xs text-muted-foreground mb-0.5">Recommended Total</p>
              <p className="text-lg font-bold text-foreground">${safeResult?.recommended_total ?? 0}</p>
            </div>
            <div className="bg-muted/40 rounded-md p-3">
              <p className="text-xs text-muted-foreground mb-0.5">Estimated Timeline</p>
              <p className="text-lg font-bold text-foreground">{safeResult?.estimated_timeline ?? 'N/A'}</p>
            </div>
          </div>
          {safeResult?.pricing_note && (
            <p className="text-sm text-muted-foreground leading-relaxed">{safeResult.pricing_note}</p>
          )}
        </div>
      </motion.div>
    </div>
  )
}
