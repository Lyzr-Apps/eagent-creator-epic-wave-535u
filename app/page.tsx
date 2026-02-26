'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import {
  FiFilm,
  FiRefreshCw,
  FiDownload,
  FiCopy,
  FiPlus,
  FiClock,
  FiCheck,
  FiAlertCircle,
  FiChevronDown,
  FiTrash2,
  FiSend,
  FiBookOpen,
  FiCamera,
  FiMic,
  FiLayers,
  FiActivity,
  FiHash,
  FiPlay,
  FiMenu
} from 'react-icons/fi'

// ─── Constants ───────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '699ff3705dcf443c546ef75a'

const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '20 40% 4%',
  '--foreground': '30 30% 95%',
  '--card': '20 40% 6%',
  '--card-foreground': '30 30% 95%',
  '--popover': '20 40% 9%',
  '--popover-foreground': '30 30% 95%',
  '--primary': '30 30% 95%',
  '--primary-foreground': '20 40% 10%',
  '--secondary': '20 35% 12%',
  '--secondary-foreground': '30 30% 95%',
  '--accent': '24 80% 45%',
  '--accent-foreground': '30 30% 98%',
  '--destructive': '0 63% 31%',
  '--destructive-foreground': '30 30% 98%',
  '--muted': '20 30% 15%',
  '--muted-foreground': '30 20% 60%',
  '--border': '20 30% 15%',
  '--input': '20 30% 20%',
  '--ring': '24 80% 45%',
  '--sidebar-background': '20 40% 5%',
  '--sidebar-foreground': '30 30% 95%',
  '--sidebar-border': '20 30% 12%',
  '--sidebar-primary': '24 80% 45%',
  '--sidebar-primary-foreground': '30 30% 98%',
  '--sidebar-accent': '20 30% 12%',
  '--sidebar-accent-foreground': '30 30% 95%',
  '--radius': '1rem',
} as any

const VIDEO_TYPES = ['Explainer', 'Tutorial', 'Ad', 'Social', 'Short Film', 'Other']
const DURATIONS = ['30s', '1min', '2min', '5min', '10min+']
const TONE_PRESETS = ['Professional', 'Casual', 'Energetic', 'Cinematic', 'Educational', 'Humorous']
const LOCAL_STORAGE_KEY = 'scriptcraft_projects'

// ─── Types ───────────────────────────────────────────────────────────────────

interface ScriptScene {
  scene_number: number
  scene_title: string
  duration: string
  transition: string
  narration: string
  direction_notes: string
}

interface SceneDesc {
  scene_number: number
  scene_title: string
  setting: string
  camera_angle: string
  lighting: string
  characters_positions: string
  props_elements: string
  onscreen_text: string
  mood_notes: string
}

interface VoiceoverScene {
  scene_number: number
  timing_cue: string
  emotion_direction: string
  narration_text: string
  pacing_notes: string
  pronunciation_guide: string
}

interface VideoProductionData {
  project_title?: string
  brief_summary?: string
  script?: {
    script_title?: string
    total_estimated_duration?: string
    scenes?: ScriptScene[]
    closing_notes?: string
  }
  scene_descriptions?: {
    visual_style_summary?: string
    color_palette?: string
    scenes?: SceneDesc[]
    production_notes?: string
  }
  voiceover?: {
    voiceover_style?: string
    recording_notes?: string
    total_word_count?: number
    scenes?: VoiceoverScene[]
    closing_direction?: string
  }
  assembly_guide?: string
}

interface ProjectHistoryItem {
  id: string
  project_title: string
  video_type: string
  timestamp: number
  data: VideoProductionData
  formData: FormState
}

interface FormState {
  topic: string
  videoType: string
  tones: string[]
  customTone: string
  duration: string
  notes: string
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_DATA: VideoProductionData = {
  project_title: 'AI in Healthcare: The Next Frontier',
  brief_summary: 'A 2-minute explainer video showcasing how AI is transforming patient diagnostics, drug discovery, and personalized medicine in the healthcare industry.',
  script: {
    script_title: 'AI in Healthcare: The Next Frontier',
    total_estimated_duration: '2 minutes',
    scenes: [
      {
        scene_number: 1,
        scene_title: 'Opening Hook',
        duration: '15 seconds',
        transition: 'FADE IN',
        narration: 'What if a machine could detect cancer before symptoms even appear? Today, artificial intelligence is making this a reality, transforming healthcare as we know it.',
        direction_notes: 'Start with a dramatic close-up of a digital scan, pulling out to reveal a modern hospital setting.'
      },
      {
        scene_number: 2,
        scene_title: 'The Problem',
        duration: '20 seconds',
        transition: 'CUT TO',
        narration: 'Healthcare faces unprecedented challenges: rising costs, doctor shortages, and diagnostic errors affecting millions. Traditional methods are struggling to keep pace with the growing demand.',
        direction_notes: 'Use split-screen showing overwhelmed hospitals and data overload visuals.'
      },
      {
        scene_number: 3,
        scene_title: 'AI Solutions',
        duration: '40 seconds',
        transition: 'SMOOTH TRANSITION',
        narration: 'AI is stepping in where human capacity falls short. Machine learning algorithms analyze medical images with 94% accuracy, Natural Language Processing reads patient records in seconds, and predictive models identify at-risk patients before emergencies strike.',
        direction_notes: 'Show animated infographics with key statistics. Use dynamic data visualization overlays.'
      },
      {
        scene_number: 4,
        scene_title: 'Real-World Impact',
        duration: '30 seconds',
        transition: 'CUT TO',
        narration: 'From detecting diabetic retinopathy in rural clinics to accelerating drug discovery from years to months, AI is already saving lives. Leading hospitals report a 30% reduction in misdiagnosis rates.',
        direction_notes: 'Show testimonial-style B-roll of doctors using AI tools, with data callouts.'
      },
      {
        scene_number: 5,
        scene_title: 'Closing CTA',
        duration: '15 seconds',
        transition: 'FADE TO',
        narration: 'The future of healthcare is intelligent, personalized, and powered by AI. Join the revolution. Visit our website to learn how AI can transform your practice.',
        direction_notes: 'End on a hopeful, forward-looking shot. Display logo and URL.'
      }
    ],
    closing_notes: 'Maintain professional yet accessible tone. Use uplifting background music. Ensure all medical statistics cited have proper sourcing.'
  },
  scene_descriptions: {
    visual_style_summary: 'Clean, modern, and clinical aesthetic with a blue-white color scheme. Mix of live-action healthcare footage with sleek motion graphics and data visualizations.',
    color_palette: 'Primary: Deep Blue (#1A3A5C), Accent: Teal (#2EC4B6), Neutral: White/Light Gray, Highlight: Warm Amber for key data points',
    scenes: [
      {
        scene_number: 1,
        scene_title: 'Opening Hook',
        setting: 'Modern hospital radiology department, dimly lit with screen glow',
        camera_angle: 'Extreme close-up on MRI scan, slowly pulling back to wide shot',
        lighting: 'Cool blue ambient light with warm accents from monitors',
        characters_positions: 'Single radiologist seated, viewed from behind',
        props_elements: 'High-res medical monitors, MRI images, holographic data overlays',
        onscreen_text: 'Title card: "AI in Healthcare" with subtle particle animation',
        mood_notes: 'Mysterious and intriguing, building anticipation'
      },
      {
        scene_number: 2,
        scene_title: 'The Problem',
        setting: 'Split-screen of busy ER and stacks of paperwork',
        camera_angle: 'Wide establishing shot transitioning to handheld documentary style',
        lighting: 'Harsh fluorescent overhead in ER, warm desk lamp on paperwork side',
        characters_positions: 'Multiple healthcare workers in motion, conveying urgency',
        props_elements: 'Medical charts, tired staff, clock showing late hours',
        onscreen_text: 'Key statistics overlaid: "250K+ diagnostic errors annually"',
        mood_notes: 'Urgent and slightly overwhelming, establishing the need for change'
      },
      {
        scene_number: 3,
        scene_title: 'AI Solutions',
        setting: 'Clean digital environment transitioning between data visualization spaces',
        camera_angle: 'Smooth tracking shots through 3D data landscapes',
        lighting: 'Bright, clean lighting with blue-teal accent glows',
        characters_positions: 'No characters - pure motion graphics and data flow',
        props_elements: 'Animated neural networks, data streams, medical image analysis grids',
        onscreen_text: '"94% accuracy in image analysis", "Seconds vs. hours", "Predictive risk scoring"',
        mood_notes: 'Dynamic, exciting, and forward-looking. The energy shifts to possibility.'
      },
      {
        scene_number: 4,
        scene_title: 'Real-World Impact',
        setting: 'Global montage: rural clinic, research lab, urban hospital',
        camera_angle: 'Medium shots of real practitioners, documentary-style',
        lighting: 'Natural and warm, showing real-world environments',
        characters_positions: 'Doctors and patients interacting positively with AI tools',
        props_elements: 'Tablets showing AI interfaces, microscopes, patient monitoring screens',
        onscreen_text: '"30% reduction in misdiagnosis", "Drug discovery: 10 years to 18 months"',
        mood_notes: 'Hopeful, grounded, and human. Focus on positive outcomes.'
      },
      {
        scene_number: 5,
        scene_title: 'Closing CTA',
        setting: 'Abstract futuristic healthcare environment, bright and open',
        camera_angle: 'Wide crane shot pulling up and away',
        lighting: 'Bright, warm golden-hour-inspired lighting',
        characters_positions: 'Silhouettes of diverse healthcare professionals looking forward',
        props_elements: 'Company logo, URL, social media handles',
        onscreen_text: '"Transform Your Practice" - CTA button animation',
        mood_notes: 'Inspiring and empowering. Leave viewers motivated to act.'
      }
    ],
    production_notes: 'All footage should be shot in 4K minimum. Motion graphics should be rendered at 60fps for smooth playback. Consider accessibility: all on-screen text should meet WCAG contrast requirements.'
  },
  voiceover: {
    voiceover_style: 'Authoritative yet warm. Think documentary narrator meets trusted advisor. Deep, resonant voice with clear enunciation.',
    recording_notes: 'Record in a treated studio with minimal reverb. Maintain consistent mic distance. Leave 0.5s silence between scenes for editing flexibility.',
    total_word_count: 147,
    scenes: [
      {
        scene_number: 1,
        timing_cue: '[0:00 - 0:15]',
        emotion_direction: 'Intriguing and contemplative, with a hint of wonder',
        narration_text: 'What if a machine could detect cancer before symptoms even appear? Today, artificial intelligence is making this a reality, transforming healthcare as we know it.',
        pacing_notes: 'Start slowly and deliberately. Pause after "appear?" for dramatic effect. Pick up pace slightly on second sentence.',
        pronunciation_guide: 'No special pronunciations required.'
      },
      {
        scene_number: 2,
        timing_cue: '[0:15 - 0:35]',
        emotion_direction: 'Concerned and urgent, conveying the weight of the problem',
        narration_text: 'Healthcare faces unprecedented challenges: rising costs, doctor shortages, and diagnostic errors affecting millions. Traditional methods are struggling to keep pace with the growing demand.',
        pacing_notes: 'Moderate pace. Emphasize "unprecedented" and "millions". Slight pause after the colon.',
        pronunciation_guide: 'Unprecedented: un-PRES-uh-den-ted'
      },
      {
        scene_number: 3,
        timing_cue: '[0:35 - 1:15]',
        emotion_direction: 'Confident and optimistic, building excitement about solutions',
        narration_text: 'AI is stepping in where human capacity falls short. Machine learning algorithms analyze medical images with 94% accuracy, Natural Language Processing reads patient records in seconds, and predictive models identify at-risk patients before emergencies strike.',
        pacing_notes: 'Energetic delivery. Use rising intonation through the list. Slight emphasis on each percentage and capability.',
        pronunciation_guide: 'Algorithms: AL-guh-rith-umz'
      },
      {
        scene_number: 4,
        timing_cue: '[1:15 - 1:45]',
        emotion_direction: 'Warm and grounded, connecting data to human impact',
        narration_text: 'From detecting diabetic retinopathy in rural clinics to accelerating drug discovery from years to months, AI is already saving lives. Leading hospitals report a 30% reduction in misdiagnosis rates.',
        pacing_notes: 'Moderate, storytelling pace. Let the human element breathe. Emphasize "saving lives".',
        pronunciation_guide: 'Retinopathy: ret-in-OP-uh-thee. Diabetic: dy-uh-BET-ik'
      },
      {
        scene_number: 5,
        timing_cue: '[1:45 - 2:00]',
        emotion_direction: 'Inspiring and empowering, call to action energy',
        narration_text: 'The future of healthcare is intelligent, personalized, and powered by AI. Join the revolution. Visit our website to learn how AI can transform your practice.',
        pacing_notes: 'Strong, declarative delivery. Build to "Join the revolution." Short pause before final CTA. End with conviction.',
        pronunciation_guide: 'No special pronunciations required.'
      }
    ],
    closing_direction: 'Final delivery should feel like a trusted advisor encouraging action. No hard-sell tone. Confident, not pushy.'
  },
  assembly_guide: '# Video Assembly Guide: AI in Healthcare\n\n## Pre-Production Checklist\n- Finalize all 5 scene scripts and visual descriptions\n- Source stock footage or schedule shoots for healthcare environments\n- Commission motion graphics for Scene 3 data visualizations\n- Book voiceover talent and studio session\n\n## Scene-by-Scene Assembly\n\n### Scene 1: Opening Hook (0:00 - 0:15)\n**Visual:** MRI close-up pull-back with title card overlay\n**Audio:** VO begins with question, subtle ambient music fades in\n**Graphics:** Particle animation title card at 0:03\n**Transition:** FADE IN from black\n\n### Scene 2: The Problem (0:15 - 0:35)\n**Visual:** Split-screen ER/paperwork montage\n**Audio:** VO continues, music shifts to minor key tension\n**Graphics:** Statistics overlay at 0:22\n**Transition:** CUT TO with subtle motion blur\n\n### Scene 3: AI Solutions (0:35 - 1:15)\n**Visual:** Full motion graphics sequence\n**Audio:** VO with energetic delivery, music builds momentum\n**Graphics:** Key stats appear as animated callouts\n**Transition:** SMOOTH TRANSITION via data particle flow\n\n### Scene 4: Real-World Impact (1:15 - 1:45)\n**Visual:** Documentary-style global montage\n**Audio:** VO warmth, music becomes hopeful\n**Graphics:** Impact statistics with subtle animations\n**Transition:** CUT TO with crossfade elements\n\n### Scene 5: Closing CTA (1:45 - 2:00)\n**Visual:** Abstract future healthcare, wide crane shot\n**Audio:** VO finale, music crescendo then resolve\n**Graphics:** Logo reveal, URL, CTA button animation\n**Transition:** FADE TO white with logo persist\n\n## Post-Production Notes\n- Color grade for consistency across scenes\n- Sound mix: VO at -6dB, music at -18dB, SFX at -12dB\n- Add captions/subtitles for accessibility\n- Export in 4K (3840x2160) and 1080p versions\n- Deliver in MP4 (H.264) and MOV (ProRes) formats'
}

// ─── Utility Helpers ─────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-4 mb-1 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-5 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-2" />
        return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part
  )
}

function getRelativeTime(timestamp: number, now: number): string {
  const diffMs = now - timestamp
  const diffMins = Math.floor(diffMs / 60000)
  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`
  return `${Math.floor(diffDays / 7)}w ago`
}

function generateFullText(data: VideoProductionData): string {
  const lines: string[] = []
  lines.push(`PROJECT: ${data?.project_title ?? 'Untitled'}`)
  lines.push(`SUMMARY: ${data?.brief_summary ?? ''}`)
  lines.push('')

  lines.push('=== FULL SCRIPT ===')
  lines.push(`Title: ${data?.script?.script_title ?? ''}`)
  lines.push(`Duration: ${data?.script?.total_estimated_duration ?? ''}`)
  lines.push('')
  const scriptScenes = Array.isArray(data?.script?.scenes) ? data.script!.scenes : []
  scriptScenes.forEach((s) => {
    lines.push(`Scene ${s?.scene_number ?? '?'}: ${s?.scene_title ?? ''}`)
    lines.push(`Duration: ${s?.duration ?? ''} | Transition: ${s?.transition ?? ''}`)
    lines.push(`Narration: ${s?.narration ?? ''}`)
    lines.push(`Direction: ${s?.direction_notes ?? ''}`)
    lines.push('')
  })
  lines.push(`Closing Notes: ${data?.script?.closing_notes ?? ''}`)
  lines.push('')

  lines.push('=== SCENE DESCRIPTIONS ===')
  lines.push(`Visual Style: ${data?.scene_descriptions?.visual_style_summary ?? ''}`)
  lines.push(`Color Palette: ${data?.scene_descriptions?.color_palette ?? ''}`)
  lines.push('')
  const sceneDescs = Array.isArray(data?.scene_descriptions?.scenes) ? data.scene_descriptions!.scenes : []
  sceneDescs.forEach((s) => {
    lines.push(`Scene ${s?.scene_number ?? '?'}: ${s?.scene_title ?? ''}`)
    lines.push(`Setting: ${s?.setting ?? ''}`)
    lines.push(`Camera: ${s?.camera_angle ?? ''}`)
    lines.push(`Lighting: ${s?.lighting ?? ''}`)
    lines.push(`Characters: ${s?.characters_positions ?? ''}`)
    lines.push(`Props: ${s?.props_elements ?? ''}`)
    lines.push(`On-Screen Text: ${s?.onscreen_text ?? ''}`)
    lines.push(`Mood: ${s?.mood_notes ?? ''}`)
    lines.push('')
  })
  lines.push(`Production Notes: ${data?.scene_descriptions?.production_notes ?? ''}`)
  lines.push('')

  lines.push('=== VOICEOVER ===')
  lines.push(`Style: ${data?.voiceover?.voiceover_style ?? ''}`)
  lines.push(`Recording Notes: ${data?.voiceover?.recording_notes ?? ''}`)
  lines.push(`Word Count: ${data?.voiceover?.total_word_count ?? 0}`)
  lines.push('')
  const voScenes = Array.isArray(data?.voiceover?.scenes) ? data.voiceover!.scenes : []
  voScenes.forEach((s) => {
    lines.push(`Scene ${s?.scene_number ?? '?'} ${s?.timing_cue ?? ''}`)
    lines.push(`Emotion: ${s?.emotion_direction ?? ''}`)
    lines.push(`Narration: ${s?.narration_text ?? ''}`)
    lines.push(`Pacing: ${s?.pacing_notes ?? ''}`)
    lines.push(`Pronunciation: ${s?.pronunciation_guide ?? ''}`)
    lines.push('')
  })
  lines.push(`Closing Direction: ${data?.voiceover?.closing_direction ?? ''}`)
  lines.push('')

  lines.push('=== ASSEMBLY GUIDE ===')
  lines.push(data?.assembly_guide ?? '')

  return lines.join('\n')
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function ToneChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-medium border-2 transition-all duration-200 ${selected ? 'bg-[hsl(24,80%,45%)] text-white border-[hsl(24,80%,45%)]' : 'bg-transparent text-muted-foreground border-border hover:border-[hsl(24,80%,45%)] hover:text-foreground'}`}
    >
      {label}
    </button>
  )
}

function SceneCard({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-border bg-secondary p-5 space-y-3">
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-8 h-8 rounded-full bg-[hsl(24,80%,45%)] text-white text-sm font-bold shrink-0">
          {number}
        </span>
        <h4 className="font-semibold text-foreground tracking-[-0.02em]">{title}</h4>
      </div>
      <div className="space-y-2 pl-11">{children}</div>
    </div>
  )
}

function FieldRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  if (!value) return null
  return (
    <div className="flex gap-2 text-sm">
      <span className="text-[hsl(24,80%,45%)] mt-0.5 shrink-0">{icon}</span>
      <div>
        <span className="text-muted-foreground font-medium">{label}:</span>{' '}
        <span className="text-foreground">{value}</span>
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <FiRefreshCw className="animate-spin text-[hsl(24,80%,45%)]" size={20} />
        <span className="text-muted-foreground text-sm font-medium tracking-[-0.02em]">Generating your video package...</span>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-6 w-3/4 bg-muted rounded-lg" />
        <Skeleton className="h-4 w-full bg-muted rounded-lg" />
        <Skeleton className="h-4 w-5/6 bg-muted rounded-lg" />
      </div>
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border-2 border-border p-5 space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8 rounded-full bg-muted" />
              <Skeleton className="h-5 w-40 bg-muted rounded-lg" />
            </div>
            <div className="pl-11 space-y-2">
              <Skeleton className="h-4 w-full bg-muted rounded-lg" />
              <Skeleton className="h-4 w-4/5 bg-muted rounded-lg" />
              <Skeleton className="h-4 w-3/5 bg-muted rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Video Production Manager', purpose: 'Coordinates all sub-agents' },
    { id: '699ff343e4985aaca897d383', name: 'Script Writer', purpose: 'Creates video scripts' },
    { id: '699ff3435dcf443c546ef752', name: 'Scene Director', purpose: 'Designs visual scenes' },
    { id: '699ff343dbc09681c218d336', name: 'Voiceover Agent', purpose: 'Generates narration cues' },
  ]

  return (
    <div className="rounded-2xl border-2 border-border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2">
        <FiActivity className="text-[hsl(24,80%,45%)]" size={14} />
        <span className="text-[10px] font-semibold text-foreground tracking-[-0.02em] uppercase">Agent Status</span>
      </div>
      <div className="space-y-2">
        {agents.map((agent) => {
          const isActive = loading && activeAgentId === MANAGER_AGENT_ID
          const isManager = agent.id === MANAGER_AGENT_ID
          return (
            <div key={agent.id} className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isActive && isManager ? 'bg-green-400 animate-pulse' : isActive && !isManager ? 'bg-yellow-400 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-foreground truncate">{agent.name}</p>
                <p className="text-[10px] text-muted-foreground truncate">{agent.purpose}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Tab Content Components ──────────────────────────────────────────────────

function FullScriptTab({ data }: { data: VideoProductionData }) {
  const scenes = Array.isArray(data?.script?.scenes) ? data.script!.scenes : []
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h3 className="text-lg font-bold text-foreground tracking-[-0.02em]">{data?.script?.script_title ?? 'Script'}</h3>
        <div className="flex items-center gap-2">
          <FiClock className="text-muted-foreground" size={14} />
          <span className="text-sm text-muted-foreground">Estimated Duration: {data?.script?.total_estimated_duration ?? 'N/A'}</span>
        </div>
      </div>

      <div className="space-y-4">
        {scenes.map((scene, idx) => (
          <SceneCard key={`script-${scene?.scene_number ?? idx}`} number={scene?.scene_number ?? idx + 1} title={scene?.scene_title ?? 'Untitled Scene'}>
            <div className="flex flex-wrap gap-2 mb-2">
              <Badge variant="outline" className="text-xs border-border text-muted-foreground">
                <FiClock className="mr-1" size={10} />{scene?.duration ?? ''}
              </Badge>
              <Badge variant="outline" className="text-xs border-border text-muted-foreground">{scene?.transition ?? ''}</Badge>
            </div>
            <div className="text-sm text-foreground leading-relaxed bg-card rounded-xl p-3 border border-border">
              {scene?.narration ?? ''}
            </div>
            {scene?.direction_notes && (
              <div className="text-xs text-muted-foreground italic mt-1">
                <FiCamera className="inline mr-1" size={10} />
                {scene.direction_notes}
              </div>
            )}
          </SceneCard>
        ))}
      </div>

      {data?.script?.closing_notes && (
        <div className="rounded-2xl border-2 border-[hsl(24,80%,45%)]/20 bg-[hsl(24,80%,45%)]/5 p-4">
          <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Closing Notes</p>
          <p className="text-sm text-foreground leading-relaxed">{data.script.closing_notes}</p>
        </div>
      )}
    </div>
  )
}

function SceneDescriptionsTab({ data }: { data: VideoProductionData }) {
  const scenes = Array.isArray(data?.scene_descriptions?.scenes) ? data.scene_descriptions!.scenes : []
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {data?.scene_descriptions?.visual_style_summary && (
          <div className="rounded-2xl border-2 border-border bg-secondary p-4">
            <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Visual Style</p>
            <p className="text-sm text-foreground leading-relaxed">{data.scene_descriptions.visual_style_summary}</p>
          </div>
        )}
        {data?.scene_descriptions?.color_palette && (
          <div className="rounded-2xl border-2 border-border bg-secondary p-4">
            <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Color Palette</p>
            <p className="text-sm text-foreground leading-relaxed">{data.scene_descriptions.color_palette}</p>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {scenes.map((scene, idx) => (
          <SceneCard key={`scene-${scene?.scene_number ?? idx}`} number={scene?.scene_number ?? idx + 1} title={scene?.scene_title ?? 'Untitled Scene'}>
            <FieldRow icon={<FiLayers size={12} />} label="Setting" value={scene?.setting ?? ''} />
            <FieldRow icon={<FiCamera size={12} />} label="Camera" value={scene?.camera_angle ?? ''} />
            <FieldRow icon={<FiActivity size={12} />} label="Lighting" value={scene?.lighting ?? ''} />
            <FieldRow icon={<FiPlay size={12} />} label="Characters" value={scene?.characters_positions ?? ''} />
            <FieldRow icon={<FiLayers size={12} />} label="Props" value={scene?.props_elements ?? ''} />
            <FieldRow icon={<FiHash size={12} />} label="On-Screen Text" value={scene?.onscreen_text ?? ''} />
            <FieldRow icon={<FiFilm size={12} />} label="Mood" value={scene?.mood_notes ?? ''} />
          </SceneCard>
        ))}
      </div>

      {data?.scene_descriptions?.production_notes && (
        <div className="rounded-2xl border-2 border-[hsl(24,80%,45%)]/20 bg-[hsl(24,80%,45%)]/5 p-4">
          <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Production Notes</p>
          <p className="text-sm text-foreground leading-relaxed">{data.scene_descriptions.production_notes}</p>
        </div>
      )}
    </div>
  )
}

function VoiceoverTab({ data }: { data: VideoProductionData }) {
  const scenes = Array.isArray(data?.voiceover?.scenes) ? data.voiceover!.scenes : []
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-4">
          {data?.voiceover?.voiceover_style && (
            <div className="flex-1 min-w-[200px] rounded-2xl border-2 border-border bg-secondary p-4">
              <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Style</p>
              <p className="text-sm text-foreground leading-relaxed">{data.voiceover.voiceover_style}</p>
            </div>
          )}
          {data?.voiceover?.recording_notes && (
            <div className="flex-1 min-w-[200px] rounded-2xl border-2 border-border bg-secondary p-4">
              <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Recording Notes</p>
              <p className="text-sm text-foreground leading-relaxed">{data.voiceover.recording_notes}</p>
            </div>
          )}
        </div>
        {typeof data?.voiceover?.total_word_count === 'number' && (
          <div className="flex items-center gap-2">
            <Badge className="bg-[hsl(24,80%,45%)] text-white border-none">{data.voiceover.total_word_count} words</Badge>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {scenes.map((scene, idx) => (
          <SceneCard key={`vo-${scene?.scene_number ?? idx}`} number={scene?.scene_number ?? idx + 1} title={scene?.timing_cue ?? `Scene ${scene?.scene_number ?? idx + 1}`}>
            {scene?.emotion_direction && (
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs border-[hsl(24,80%,45%)]/30 text-[hsl(24,80%,45%)]">{scene.emotion_direction}</Badge>
              </div>
            )}
            <div className="text-sm text-foreground leading-relaxed bg-card rounded-xl p-3 border border-border">
              {scene?.narration_text ?? ''}
            </div>
            {scene?.pacing_notes && (
              <div className="text-xs text-muted-foreground mt-1">
                <FiMic className="inline mr-1" size={10} />
                <span className="font-medium">Pacing:</span> {scene.pacing_notes}
              </div>
            )}
            {scene?.pronunciation_guide && (
              <div className="text-xs text-muted-foreground mt-1">
                <FiBookOpen className="inline mr-1" size={10} />
                <span className="font-medium">Pronunciation:</span> {scene.pronunciation_guide}
              </div>
            )}
          </SceneCard>
        ))}
      </div>

      {data?.voiceover?.closing_direction && (
        <div className="rounded-2xl border-2 border-[hsl(24,80%,45%)]/20 bg-[hsl(24,80%,45%)]/5 p-4">
          <p className="text-xs font-semibold text-[hsl(24,80%,45%)] mb-1 uppercase tracking-wide">Closing Direction</p>
          <p className="text-sm text-foreground leading-relaxed">{data.voiceover.closing_direction}</p>
        </div>
      )}
    </div>
  )
}

function AssemblyGuideTab({ data }: { data: VideoProductionData }) {
  return (
    <div className="space-y-4">
      {data?.assembly_guide ? (
        <div className="rounded-2xl border-2 border-border bg-secondary p-6">
          {renderMarkdown(data.assembly_guide)}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No assembly guide available.</p>
      )}
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  // Form state
  const [formData, setFormData] = useState<FormState>({
    topic: '',
    videoType: '',
    tones: [],
    customTone: '',
    duration: '',
    notes: '',
  })

  // App state
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [responseData, setResponseData] = useState<VideoProductionData | null>(null)
  const [activeTab, setActiveTab] = useState('script')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [showSampleData, setShowSampleData] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState(false)
  const [projectHistory, setProjectHistory] = useState<ProjectHistoryItem[]>([])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const exportMenuRef = useRef<HTMLDivElement>(null)

  // Initialize timestamp and load history
  useEffect(() => {
    setCurrentTime(Date.now())
    const interval = setInterval(() => setCurrentTime(Date.now()), 60000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setProjectHistory(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Close export menu on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setShowExportMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Save to history
  const saveToHistory = useCallback((data: VideoProductionData, form: FormState) => {
    setProjectHistory((prev) => {
      const newItem: ProjectHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        project_title: data?.project_title ?? form.topic ?? 'Untitled Project',
        video_type: form.videoType || 'Other',
        timestamp: Date.now(),
        data,
        formData: form,
      }
      const updated = [newItem, ...prev].slice(0, 20)
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // quota exceeded
      }
      return updated
    })
  }, [])

  // Generate
  const handleGenerate = useCallback(async () => {
    if (!formData.topic.trim()) {
      setError('Please enter a video topic to get started.')
      return
    }

    setLoading(true)
    setError(null)
    setResponseData(null)
    setShowSampleData(false)
    setActiveAgentId(MANAGER_AGENT_ID)
    setActiveTab('script')

    const tonesStr = formData.tones.length > 0 ? formData.tones.join(', ') : 'Professional'
    const message = `Video Brief:
- Topic: ${formData.topic}
- Video Type: ${formData.videoType || 'Explainer'}
- Tone/Style: ${tonesStr}
- Target Duration: ${formData.duration || '2min'}
- Additional Notes: ${formData.notes || 'None'}

Please create a complete video production package with script, scene descriptions, voiceover text, and an assembly guide.`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (result.success && result.response) {
        const parsed = parseLLMJson(result.response)

        let data: VideoProductionData | null = null

        if (parsed?.result && typeof parsed.result === 'object' && !Array.isArray(parsed.result)) {
          data = parsed.result as VideoProductionData
        } else if (parsed?.project_title) {
          data = parsed as VideoProductionData
        } else if (parsed?.response?.result) {
          data = parsed.response.result as VideoProductionData
        } else if (parsed?.script || parsed?.scene_descriptions || parsed?.voiceover) {
          data = parsed as VideoProductionData
        }

        if (data) {
          setResponseData(data)
          saveToHistory(data, formData)
        } else {
          setError('Received a response but could not parse the video package data. Please try again.')
        }
      } else {
        setError(result.error ?? 'Failed to generate video package. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [formData, saveToHistory])

  // Toggle tone
  const toggleTone = useCallback((tone: string) => {
    setFormData((prev) => ({
      ...prev,
      tones: prev.tones.includes(tone) ? prev.tones.filter((t) => t !== tone) : [...prev.tones, tone],
    }))
  }, [])

  // Add custom tone
  const addCustomTone = useCallback(() => {
    if (formData.customTone.trim() && !formData.tones.includes(formData.customTone.trim())) {
      setFormData((prev) => ({
        ...prev,
        tones: [...prev.tones, prev.customTone.trim()],
        customTone: '',
      }))
    }
  }, [formData.customTone, formData.tones])

  // Load project from history
  const loadProject = useCallback((item: ProjectHistoryItem) => {
    setResponseData(item.data)
    setFormData(item.formData)
    setActiveTab('script')
    setError(null)
    setShowSampleData(false)
  }, [])

  // Delete project from history
  const deleteProject = useCallback((id: string) => {
    setProjectHistory((prev) => {
      const updated = prev.filter((p) => p.id !== id)
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // ignore
      }
      return updated
    })
  }, [])

  // New project
  const newProject = useCallback(() => {
    setFormData({ topic: '', videoType: '', tones: [], customTone: '', duration: '', notes: '' })
    setResponseData(null)
    setError(null)
    setActiveTab('script')
    setShowSampleData(false)
  }, [])

  // Copy all
  const handleCopyAll = useCallback(async () => {
    const dataToUse = showSampleData ? SAMPLE_DATA : responseData
    if (!dataToUse) return
    const text = generateFullText(dataToUse)
    const success = await copyToClipboard(text)
    if (success) {
      setCopyFeedback(true)
      setTimeout(() => setCopyFeedback(false), 2000)
    }
    setShowExportMenu(false)
  }, [responseData, showSampleData])

  // Download as txt
  const handleDownload = useCallback(() => {
    const dataToUse = showSampleData ? SAMPLE_DATA : responseData
    if (!dataToUse) return
    const text = generateFullText(dataToUse)
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(dataToUse?.project_title ?? 'video-package').replace(/\s+/g, '-').toLowerCase()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }, [responseData, showSampleData])

  // Determine what data to show
  const displayData = showSampleData ? SAMPLE_DATA : responseData
  const hasResults = displayData !== null

  return (
    <InlineErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
        <div className="flex h-screen overflow-hidden">
          {/* ─── Sidebar ─────────────────────────────────────────── */}
          <aside className={`shrink-0 border-r-2 border-border bg-card flex flex-col transition-all duration-300 ${sidebarOpen ? 'w-[280px]' : 'w-0 overflow-hidden'}`}>
            {/* Sidebar Header */}
            <div className="p-5 border-b-2 border-border">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-[hsl(24,80%,45%)] flex items-center justify-center shrink-0">
                  <FiFilm className="text-white" size={18} />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm font-bold text-foreground tracking-[-0.02em]">ScriptCraft AI</h1>
                  <p className="text-[10px] text-muted-foreground">Video Production Studio</p>
                </div>
              </div>
              <Button
                onClick={newProject}
                className="w-full bg-secondary hover:bg-muted text-foreground border-2 border-border rounded-xl h-9 text-xs font-medium transition-all duration-200"
                variant="outline"
              >
                <FiPlus className="mr-1.5" size={14} />
                New Project
              </Button>
            </div>

            {/* Project History */}
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="px-5 py-3">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Recent Projects</span>
              </div>
              <ScrollArea className="flex-1 px-3">
                {projectHistory.length === 0 ? (
                  <div className="px-2 py-8 text-center">
                    <FiFilm className="mx-auto text-muted-foreground/30 mb-2" size={24} />
                    <p className="text-xs text-muted-foreground">No projects yet</p>
                  </div>
                ) : (
                  <div className="space-y-1 pb-4">
                    {projectHistory.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => loadProject(item)}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-secondary transition-all duration-200 group relative"
                      >
                        <p className="text-xs font-medium text-foreground truncate pr-6">{item.project_title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-border text-muted-foreground">{item.video_type}</Badge>
                          <span className="text-[10px] text-muted-foreground">{currentTime > 0 ? getRelativeTime(item.timestamp, currentTime) : ''}</span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteProject(item.id) }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-opacity"
                        >
                          <FiTrash2 size={12} />
                        </button>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>

            {/* Agent Status */}
            <div className="p-3 border-t-2 border-border">
              <AgentStatusPanel activeAgentId={activeAgentId} loading={loading} />
            </div>
          </aside>

          {/* ─── Main Content ─────────────────────────────────────── */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {/* Header */}
            <header className="shrink-0 border-b-2 border-border bg-card px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-muted-foreground hover:text-foreground transition-colors p-1">
                  <FiMenu size={20} />
                </button>
                <div>
                  <h1 className="text-lg font-bold text-foreground tracking-[-0.02em]">ScriptCraft AI</h1>
                  <p className="text-xs text-muted-foreground">Video Script & Production Studio</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {/* Sample Data Toggle */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={showSampleData}
                    onCheckedChange={setShowSampleData}
                  />
                </div>

                {/* Export Menu */}
                {hasResults && (
                  <div className="relative" ref={exportMenuRef}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowExportMenu(!showExportMenu)}
                      className="rounded-xl border-2 border-border text-foreground hover:bg-secondary text-xs h-8"
                    >
                      <FiDownload className="mr-1.5" size={13} />
                      Export
                      <FiChevronDown className="ml-1" size={12} />
                    </Button>
                    {showExportMenu && (
                      <div className="absolute right-0 top-full mt-1 bg-popover border-2 border-border rounded-xl shadow-2xl z-50 py-1 min-w-[160px]">
                        <button onClick={handleCopyAll} className="w-full px-3 py-2 text-left text-xs text-foreground hover:bg-secondary flex items-center gap-2 transition-colors">
                          {copyFeedback ? <FiCheck size={13} className="text-green-400" /> : <FiCopy size={13} />}
                          {copyFeedback ? 'Copied!' : 'Copy All'}
                        </button>
                        <button onClick={handleDownload} className="w-full px-3 py-2 text-left text-xs text-foreground hover:bg-secondary flex items-center gap-2 transition-colors">
                          <FiDownload size={13} />
                          Download as TXT
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </header>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-5xl mx-auto p-6 space-y-6">
                {/* ─── Input Panel ──────────────────────────────── */}
                <Card className="rounded-2xl border-2 border-border bg-card shadow-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold tracking-[-0.02em] flex items-center gap-2">
                      <FiSend className="text-[hsl(24,80%,45%)]" size={16} />
                      Video Brief
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Row 1: Topic */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">Video Topic</Label>
                      <Input
                        placeholder="e.g., How AI is transforming healthcare"
                        value={formData.topic}
                        onChange={(e) => setFormData((prev) => ({ ...prev, topic: e.target.value }))}
                        className="rounded-xl border-2 border-border bg-input text-foreground placeholder:text-muted-foreground/50 h-10"
                      />
                    </div>

                    {/* Row 2: Type + Duration */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground">Video Type</Label>
                        <Select value={formData.videoType} onValueChange={(v) => setFormData((prev) => ({ ...prev, videoType: v }))}>
                          <SelectTrigger className="rounded-xl border-2 border-border bg-input text-foreground h-10">
                            <SelectValue placeholder="Select type..." />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-2 border-border bg-popover">
                            {VIDEO_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>{t}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium text-muted-foreground">Target Duration</Label>
                        <Select value={formData.duration} onValueChange={(v) => setFormData((prev) => ({ ...prev, duration: v }))}>
                          <SelectTrigger className="rounded-xl border-2 border-border bg-input text-foreground h-10">
                            <SelectValue placeholder="Select duration..." />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-2 border-border bg-popover">
                            {DURATIONS.map((d) => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Row 3: Tone/Style */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">Tone / Style</Label>
                      <div className="flex flex-wrap gap-2">
                        {TONE_PRESETS.map((tone) => (
                          <ToneChip key={tone} label={tone} selected={formData.tones.includes(tone)} onClick={() => toggleTone(tone)} />
                        ))}
                        {formData.tones.filter((t) => !TONE_PRESETS.includes(t)).map((t) => (
                          <ToneChip key={t} label={t} selected onClick={() => toggleTone(t)} />
                        ))}
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Input
                          placeholder="Add custom tone..."
                          value={formData.customTone}
                          onChange={(e) => setFormData((prev) => ({ ...prev, customTone: e.target.value }))}
                          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTone() } }}
                          className="rounded-xl border-2 border-border bg-input text-foreground placeholder:text-muted-foreground/50 h-8 text-xs flex-1"
                        />
                        <Button onClick={addCustomTone} variant="outline" size="sm" className="rounded-xl border-2 border-border h-8 text-xs text-foreground hover:bg-secondary px-3">
                          <FiPlus size={12} />
                        </Button>
                      </div>
                    </div>

                    {/* Row 4: Notes */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">Additional Notes</Label>
                      <Textarea
                        placeholder="Any specific requirements, references, or constraints..."
                        value={formData.notes}
                        onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                        rows={3}
                        className="rounded-xl border-2 border-border bg-input text-foreground placeholder:text-muted-foreground/50 resize-none"
                      />
                    </div>

                    {/* CTA Button */}
                    <div className="flex items-center gap-3 pt-1">
                      <Button
                        onClick={handleGenerate}
                        disabled={loading || !formData.topic.trim()}
                        className="flex-1 h-11 rounded-xl bg-[hsl(24,80%,45%)] hover:bg-[hsl(24,80%,50%)] text-white font-semibold text-sm tracking-[-0.02em] transition-all duration-200 shadow-lg shadow-[hsl(24,80%,45%)]/20 disabled:opacity-50"
                      >
                        {loading ? (
                          <>
                            <FiRefreshCw className="mr-2 animate-spin" size={16} />
                            Generating...
                          </>
                        ) : (
                          <>
                            <FiFilm className="mr-2" size={16} />
                            Generate Video Package
                          </>
                        )}
                      </Button>
                      {(responseData !== null) && !loading && (
                        <Button
                          onClick={handleGenerate}
                          variant="outline"
                          className="h-11 rounded-xl border-2 border-border text-foreground hover:bg-secondary px-4"
                          title="Regenerate"
                        >
                          <FiRefreshCw size={16} />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* ─── Error State ──────────────────────────────── */}
                {error && (
                  <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/5 p-4 flex items-start gap-3">
                    <FiAlertCircle className="text-destructive shrink-0 mt-0.5" size={16} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground font-medium">Generation Failed</p>
                      <p className="text-xs text-muted-foreground mt-1">{error}</p>
                    </div>
                    <Button onClick={handleGenerate} variant="outline" size="sm" className="rounded-xl border-2 border-border text-foreground hover:bg-secondary text-xs shrink-0">
                      <FiRefreshCw className="mr-1" size={12} />
                      Retry
                    </Button>
                  </div>
                )}

                {/* ─── Output Panel ─────────────────────────────── */}
                {loading && <LoadingSkeleton />}

                {!loading && !hasResults && !error && (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-20 h-20 rounded-3xl bg-secondary border-2 border-border flex items-center justify-center mb-6">
                      <FiFilm className="text-muted-foreground/40" size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-foreground tracking-[-0.02em] mb-2">Describe your video idea to get started</h3>
                    <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
                      Fill in the brief above and our AI agents will create a complete production package including script, scene descriptions, voiceover text, and an assembly guide.
                    </p>
                    <p className="text-xs text-muted-foreground mt-4">
                      Or toggle &quot;Sample Data&quot; to preview the output format.
                    </p>
                  </div>
                )}

                {!loading && hasResults && displayData && (
                  <div className="space-y-4">
                    {/* Project Header */}
                    <div className="space-y-2">
                      <h2 className="text-xl font-bold text-foreground tracking-[-0.02em]">{displayData?.project_title ?? 'Video Production Package'}</h2>
                      {displayData?.brief_summary && (
                        <p className="text-sm text-muted-foreground leading-relaxed">{displayData.brief_summary}</p>
                      )}
                    </div>

                    <Separator className="bg-border" />

                    {/* Tabs */}
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                      <TabsList className="w-full bg-secondary rounded-xl p-1 h-auto flex">
                        <TabsTrigger
                          value="script"
                          className="flex-1 rounded-lg text-xs font-medium py-2.5 data-[state=active]:bg-[hsl(24,80%,45%)] data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200 text-muted-foreground"
                        >
                          <FiBookOpen className="mr-1.5 hidden sm:inline" size={13} />
                          Full Script
                        </TabsTrigger>
                        <TabsTrigger
                          value="scenes"
                          className="flex-1 rounded-lg text-xs font-medium py-2.5 data-[state=active]:bg-[hsl(24,80%,45%)] data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200 text-muted-foreground"
                        >
                          <FiCamera className="mr-1.5 hidden sm:inline" size={13} />
                          Scenes
                        </TabsTrigger>
                        <TabsTrigger
                          value="voiceover"
                          className="flex-1 rounded-lg text-xs font-medium py-2.5 data-[state=active]:bg-[hsl(24,80%,45%)] data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200 text-muted-foreground"
                        >
                          <FiMic className="mr-1.5 hidden sm:inline" size={13} />
                          Voiceover
                        </TabsTrigger>
                        <TabsTrigger
                          value="assembly"
                          className="flex-1 rounded-lg text-xs font-medium py-2.5 data-[state=active]:bg-[hsl(24,80%,45%)] data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-200 text-muted-foreground"
                        >
                          <FiLayers className="mr-1.5 hidden sm:inline" size={13} />
                          Assembly
                        </TabsTrigger>
                      </TabsList>

                      <div className="mt-4">
                        <TabsContent value="script" className="mt-0">
                          <FullScriptTab data={displayData} />
                        </TabsContent>
                        <TabsContent value="scenes" className="mt-0">
                          <SceneDescriptionsTab data={displayData} />
                        </TabsContent>
                        <TabsContent value="voiceover" className="mt-0">
                          <VoiceoverTab data={displayData} />
                        </TabsContent>
                        <TabsContent value="assembly" className="mt-0">
                          <AssemblyGuideTab data={displayData} />
                        </TabsContent>
                      </div>
                    </Tabs>

                    {/* Action Bar */}
                    <div className="flex items-center justify-end gap-3 pt-2 pb-8">
                      <Button
                        onClick={handleGenerate}
                        variant="outline"
                        className="rounded-xl border-2 border-border text-foreground hover:bg-secondary text-xs h-9"
                        disabled={loading || !formData.topic.trim()}
                      >
                        <FiRefreshCw className="mr-1.5" size={13} />
                        Regenerate
                      </Button>
                      <Button
                        onClick={handleCopyAll}
                        variant="outline"
                        className="rounded-xl border-2 border-border text-foreground hover:bg-secondary text-xs h-9"
                      >
                        {copyFeedback ? <FiCheck className="mr-1.5 text-green-400" size={13} /> : <FiCopy className="mr-1.5" size={13} />}
                        {copyFeedback ? 'Copied!' : 'Copy All'}
                      </Button>
                      <Button
                        onClick={handleDownload}
                        className="rounded-xl bg-[hsl(24,80%,45%)] hover:bg-[hsl(24,80%,50%)] text-white text-xs h-9 shadow-md shadow-[hsl(24,80%,45%)]/20"
                      >
                        <FiDownload className="mr-1.5" size={13} />
                        Download TXT
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </InlineErrorBoundary>
  )
}
