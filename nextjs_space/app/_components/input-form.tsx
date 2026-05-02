'use client'

import { useState, useEffect } from 'react'
import { User, Briefcase, Link2, MessageSquare, DollarSign, Clock, ChevronDown, ChevronUp, Sparkles, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export interface FreelancerProfile {
  freelancer_name: string
  specialization: string
  years_experience: number
  portfolio_examples: string[]
  tone: string
  minimum_price: number
  maximum_price: number
  preferred_timeline: string
}

const TONE_OPTIONS = [
  'Professional & Concise',
  'Friendly & Approachable',
  'Confident & Expert',
  'Casual & Conversational',
  'Formal & Corporate',
]

const DEFAULT_PROFILE: FreelancerProfile = {
  freelancer_name: '',
  specialization: '',
  years_experience: 3,
  portfolio_examples: [''],
  tone: 'Professional & Concise',
  minimum_price: 500,
  maximum_price: 3000,
  preferred_timeline: '2-3 weeks',
}

interface InputFormProps {
  onGenerate: (jobPost: string, profile: FreelancerProfile) => void
  isLoading: boolean
  savedProfile: FreelancerProfile | null
}

export default function InputForm({ onGenerate, isLoading, savedProfile }: InputFormProps) {
  const [jobPostText, setJobPostText] = useState('')
  const [profile, setProfile] = useState<FreelancerProfile>(DEFAULT_PROFILE)
  const [profileExpanded, setProfileExpanded] = useState(true)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    if (savedProfile && !initialized) {
      setProfile(savedProfile)
      setInitialized(true)
    } else if (!initialized) {
      setInitialized(true)
    }
  }, [savedProfile, initialized])

  const updateProfile = (key: keyof FreelancerProfile, value: any) => {
    setProfile((prev: FreelancerProfile) => ({ ...(prev ?? {}), [key]: value }))
  }

  const updatePortfolioLink = (index: number, value: string) => {
    const links = [...(profile?.portfolio_examples ?? [])]
    links[index] = value
    updateProfile('portfolio_examples', links)
  }

  const addPortfolioLink = () => {
    updateProfile('portfolio_examples', [...(profile?.portfolio_examples ?? []), ''])
  }

  const removePortfolioLink = (index: number) => {
    const links = (profile?.portfolio_examples ?? []).filter((_: string, i: number) => i !== index)
    updateProfile('portfolio_examples', links?.length ? links : [''])
  }

  const handleSubmit = () => {
    if (!jobPostText?.trim?.()) {
      toast.error('Please paste a job post text')
      return
    }
    if (!profile?.specialization?.trim?.()) {
      toast.error('Please enter your specialization')
      return
    }
    onGenerate?.(jobPostText, profile)
  }

  return (
    <div className="bg-card rounded-lg shadow-md overflow-hidden">
      {/* Job Post Input */}
      <div className="p-5 border-b border-border">
        <label className="text-sm font-medium text-foreground flex items-center gap-2 mb-2">
          <Briefcase className="w-4 h-4 text-primary" />
          Job Post Text <span className="text-destructive">*</span>
        </label>
        <textarea
          value={jobPostText ?? ''}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setJobPostText(e?.target?.value ?? '')}
          placeholder="Paste the full Upwork job post here...\n\nInclude title, description, budget, skills, and any requirements."
          className="w-full h-48 px-3 py-2.5 bg-muted/50 border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-y"
        />
      </div>

      {/* Profile Section */}
      <div className="border-b border-border">
        <button
          type="button"
          onClick={() => setProfileExpanded(!profileExpanded)}
          className="w-full p-5 flex items-center justify-between hover:bg-muted/30 transition-colors"
        >
          <span className="text-sm font-medium text-foreground flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Freelancer Profile
          </span>
          {profileExpanded ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>

        {profileExpanded && (
          <div className="px-5 pb-5 space-y-4">
            {/* Name */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Name (optional)</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={profile?.freelancer_name ?? ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('freelancer_name', e?.target?.value ?? '')}
                  placeholder="Your name"
                  className="w-full pl-10 pr-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
            </div>

            {/* Specialization */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">
                Specialization <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  value={profile?.specialization ?? ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('specialization', e?.target?.value ?? '')}
                  placeholder="e.g. Squarespace developer for service businesses"
                  className="w-full pl-10 pr-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
            </div>

            {/* Experience */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 block">Years of Experience</label>
              <input
                type="number"
                min={0}
                max={50}
                value={profile?.years_experience ?? 3}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('years_experience', parseInt(e?.target?.value ?? '3') || 0)}
                className="w-24 px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>

            {/* Portfolio */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Link2 className="w-3 h-3" /> Portfolio Links
              </label>
              <div className="space-y-2">
                {(profile?.portfolio_examples ?? ['']).map((link: string, i: number) => (
                  <div key={i} className="flex gap-2">
                    <input
                      type="text"
                      value={link ?? ''}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => updatePortfolioLink(i, e?.target?.value ?? '')}
                      placeholder="https://example.com"
                      className="flex-1 px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                    />
                    {(profile?.portfolio_examples?.length ?? 0) > 1 && (
                      <button
                        type="button"
                        onClick={() => removePortfolioLink(i)}
                        className="px-2 text-muted-foreground hover:text-destructive transition-colors text-sm"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addPortfolioLink}
                  className="text-xs text-primary hover:text-primary/80 transition-colors font-medium"
                >
                  + Add link
                </button>
              </div>
            </div>

            {/* Tone */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> Communication Tone
              </label>
              <select
                value={profile?.tone ?? 'Professional & Concise'}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) => updateProfile('tone', e?.target?.value ?? '')}
                className="w-full px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                {TONE_OPTIONS.map((t: string) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Budget Range */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> Min Budget
                </label>
                <input
                  type="number"
                  min={0}
                  value={profile?.minimum_price ?? 500}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('minimum_price', parseInt(e?.target?.value ?? '0') || 0)}
                  className="w-full px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                  <DollarSign className="w-3 h-3" /> Max Budget
                </label>
                <input
                  type="number"
                  min={0}
                  value={profile?.maximum_price ?? 3000}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('maximum_price', parseInt(e?.target?.value ?? '0') || 0)}
                  className="w-full px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
            </div>

            {/* Timeline */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Preferred Timeline
              </label>
              <input
                type="text"
                value={profile?.preferred_timeline ?? ''}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateProfile('preferred_timeline', e?.target?.value ?? '')}
                placeholder="e.g. 2-3 weeks"
                className="w-full px-3 py-2 bg-muted/50 border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />
            </div>
          </div>
        )}
      </div>

      {/* Generate Button */}
      <div className="p-5">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full py-3 bg-primary text-primary-foreground rounded-md font-medium text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Proposal
            </>
          )}
        </button>
      </div>
    </div>
  )
}
