"use client"

// Agent editor page with Assign Number modal
import { useState, useEffect, Suspense, useRef } from "react"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import Link from "next/link"
import { toast } from "sonner"
import { createAgent, updateAgent, getAgentById } from "@/lib/api/agents"
import {
  ArrowLeft,
  MoreHorizontal,
  Settings,
  ChevronDown,
  Zap,
  BookOpen,
  Mic,
  Activity,
  Phone as PhoneIcon,
  BarChart2,
  Shield,
  Link2,
  Puzzle,
  Play,
  X,
  User,
  Bot,
  PhoneOff,
  FileText,
  ExternalLink,
  Braces,
  Code,
  Hash,
  Database,
  CalendarCheck,
  RefreshCw,
  Mail,
  Plus,
  Globe,
  MessageSquare,
  PhoneForwarded,
  Webhook,
  type LucideIcon,
  Loader2,
  CheckCircle2,
  Volume2,
  Gauge,
  AlertCircle,
  Search,
  Upload,
  Eye,
  EyeOff,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"
import dynamic from "next/dynamic"
import { TEMPLATES, type Template, type TemplateTabData } from "@/components/dashboard/template-picker-modal"
import { LiveCallOverlay } from "@/components/dashboard/live-call-overlay"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Dynamically import SystemPromptEditor to avoid module resolution caching issues
const SystemPromptEditor = dynamic(
  () => import("./prompt-editor").then((mod) => ({ default: mod.SystemPromptEditor })),
  { loading: () => <div className="p-8 text-center text-muted-foreground">Loading prompt editor...</div> }
)

// LLM options — OpenRouter + Groq (matches worker _build_llm)
const LLM_OPTIONS = [
  { id: "openai/gpt-4o",                    name: "GPT-4o",             provider: "OpenRouter" },
  { id: "openai/gpt-4o-mini",               name: "GPT-4o Mini",        provider: "OpenRouter" },
  { id: "google/gemini-2.5-flash",          name: "Gemini 2.5 Flash",   provider: "OpenRouter" },
  { id: "anthropic/claude-sonnet-4",        name: "Claude Sonnet 4",    provider: "OpenRouter" },
  { id: "meta-llama/llama-4-maverick",      name: "Llama 4 Maverick",   provider: "OpenRouter" },
  { id: "llama-3.3-70b-versatile",          name: "Llama 3.3 70B",      provider: "Groq" },
  { id: "qwen/qwen3-32b",                   name: "Qwen3 32B",          provider: "Groq" },
  { id: "llama-3.1-8b-instant",             name: "Llama 3.1 8B",       provider: "Groq" },
]

// STT (Speech-to-Text) options — Deepgram + Local (matches worker _build_stt)
const STT_OPTIONS = [
  {
    id: "nova-3", name: "Nova-3", provider: "Deepgram",
    badge: "Recommended", latency: "~100ms", accuracy: "High",
    languages: ["English", "Spanish", "French", "German", "Portuguese", "Italian", "Dutch", "Japanese", "Chinese", "Korean", "Arabic", "Hindi", "Russian", "Polish", "Turkish"],
  },
  {
    id: "nova-3-medical", name: "Nova-3 Medical", provider: "Deepgram",
    badge: "Medical", latency: "~100ms", accuracy: "Very High",
    languages: ["English"],
  },
  {
    id: "nova-2", name: "Nova-2", provider: "Deepgram",
    badge: null, latency: "~110ms", accuracy: "High",
    languages: ["English", "Spanish", "French", "German", "Portuguese", "Italian", "Dutch", "Japanese", "Chinese", "Korean"],
  },
  {
    id: "whisper-large-v3", name: "Whisper Large v3", provider: "Local",
    badge: "Self-hosted", latency: "~250ms", accuracy: "Very High",
    languages: ["English", "Spanish", "French", "German", "Portuguese", "Italian", "Dutch", "Japanese", "Chinese", "Korean", "Arabic", "Hindi", "Russian", "Polish", "Turkish", "Swedish", "Norwegian", "Danish", "Finnish", "Greek"],
  },
]

// Voice options (Cartesia — used for handleSave voice_id fallback)
const VOICE_OPTIONS = [
  { id: "694f9389-aac1-45b6-b726-9d9369183238", name: "Sarah",  accent: "American", gender: "Female" },
  { id: "42b39f37-515f-4eee-8546-73e841679c1d", name: "James",  accent: "American", gender: "Male" },
  { id: "f786b574-daa5-4673-aa0c-cbe3e8534c02", name: "Katie",  accent: "American", gender: "Female" },
  { id: "5ee9feff-1265-424a-9d7f-8e4d431a12c7", name: "Ronald", accent: "American", gender: "Male" },
]

// Voice models (TTS engine) — Cartesia Sonic
const VOICE_MODELS = [
  { id: "sonic-2", name: "Sonic 2 (Latest)",   latency: "~80ms",  recommended: true },
  { id: "sonic-english", name: "Sonic English", latency: "~90ms",  recommended: false },
  { id: "sonic-multilingual", name: "Sonic Multilingual", latency: "~120ms", recommended: false },
]

// Cartesia voices — all free/featured (real voice IDs from Cartesia API)
const CARTESIA_VOICES = [
  { id: "694f9389-aac1-45b6-b726-9d9369183238", name: "Sarah",      gender: "F", age: "Young",       type: "Cartesia", accent: "American",  desc: "Mindful Woman" },
  { id: "e07c00bc-4134-4eae-9ea4-1a55fb45746b", name: "Brooke",     gender: "F", age: "Young",       type: "Cartesia", accent: "American",  desc: "Big Sister" },
  { id: "f786b574-daa5-4673-aa0c-cbe3e8534c02", name: "Katie",      gender: "F", age: "Young",       type: "Cartesia", accent: "American",  desc: "Friendly Fixer" },
  { id: "9626c31c-bec5-4cca-baa8-f8ba9e84c8bc", name: "Jacqueline", gender: "F", age: "Middle Aged", type: "Cartesia", accent: "American",  desc: "Reassuring Agent" },
  { id: "6ccbfb76-1fc6-48f7-b71d-91ac6298247b", name: "Tessa",      gender: "F", age: "Young",       type: "Cartesia", accent: "American",  desc: "Kind Companion" },
  { id: "f4c1a0b2-669d-403f-b440-4b34b34856aa", name: "Nora",       gender: "F", age: "Middle Aged", type: "Cartesia", accent: "American",  desc: "Calm Companion" },
  { id: "dda51133-5d43-4a3b-84e6-e68c13f60cba", name: "Lily",       gender: "F", age: "Young",       type: "Cartesia", accent: "American",  desc: "Casual Pal" },
  { id: "bf0a246a-8642-498a-9950-80c35e9276b5", name: "Sophie",     gender: "F", age: "Young",       type: "Cartesia", accent: "British",   desc: "Teacher" },
  { id: "5ee9feff-1265-424a-9d7f-8e4d431a12c7", name: "Ronald",     gender: "M", age: "Middle Aged", type: "Cartesia", accent: "American",  desc: "Thinker" },
  { id: "0b32066b-2bcc-44b9-89ab-0223a09d1606", name: "Carson",     gender: "M", age: "Young",       type: "Cartesia", accent: "American",  desc: "Friendly Support" },
  { id: "41468051-3a85-4b68-92ad-64add250d369", name: "Cory",       gender: "M", age: "Young",       type: "Cartesia", accent: "American",  desc: "Relaxed Voice" },
  { id: "41f3c367-e0a8-4a85-89e0-c27bae9c9b6d", name: "Liam",       gender: "M", age: "Young",       type: "Cartesia", accent: "American",  desc: "Guy Next Door" },
  { id: "42b39f37-515f-4eee-8546-73e841679c1d", name: "James",      gender: "M", age: "Middle Aged", type: "Cartesia", accent: "American",  desc: "Navigator" },
]

// Local Piper voices (self-hosted)
const LOCAL_VOICES = [
  { id: "en_US-amy-medium",     name: "Amy",    gender: "F", age: "Young",       type: "Local", accent: "American",  desc: "Piper Default" },
  { id: "en_US-ryan-medium",    name: "Ryan",   gender: "M", age: "Young",       type: "Local", accent: "American",  desc: "Piper Male" },
  { id: "en_GB-alba-medium",    name: "Alba",   gender: "F", age: "Young",       type: "Local", accent: "British",   desc: "Piper British" },
]

// Language options
const LANGUAGE_OPTIONS = [
  { id: "en-US", name: "English (US)", flag: "US" },
  { id: "en-GB", name: "English (UK)", flag: "GB" },
  { id: "es-ES", name: "Spanish", flag: "ES" },
  { id: "fr-FR", name: "French", flag: "FR" },
  { id: "de-DE", name: "German", flag: "DE" },
]

// Settings sections for modal
const SETTINGS_SECTIONS = [
  { id: "functions", label: "Functions", icon: Zap, description: "Add custom functions and tools" },
  { id: "knowledge", label: "Knowledge Base", icon: BookOpen, description: "Connect documents and data sources" },
  { id: "speech", label: "Advanced Settings", icon: Settings, description: "Configure voice, audio, scheduling, and call limits" },
  { id: "transcription", label: "Realtime Transcription", icon: Activity, description: "Live transcription options" },
  { id: "call", label: "Call Settings", icon: PhoneIcon, description: "Call routing and transfer rules" },
  { id: "extraction", label: "Post-Call Extraction", icon: BarChart2, description: "Extract data after calls" },
  { id: "security", label: "Security & Fallback", icon: Shield, description: "Safety rules and fallbacks" },
  { id: "webhooks", label: "Webhook Settings", icon: Link2, description: "Configure webhook endpoints" },
  { id: "mcps", label: "MCPs", icon: Puzzle, description: "Model context protocols" },
]

// Simulated conversation for demo
const DEMO_CONVERSATION = [
  { role: "agent" as const, content: "Hello! Thanks for calling Acme Healthcare. How can I help you today?", latency: 890 },
  { role: "user" as const, content: "Hi, I\u2019d like to schedule an appointment with Dr. Smith." },
  { role: "agent" as const, content: "Of course! I\u2019d be happy to help you schedule an appointment with Dr. Smith. Let me check her availability. Could you tell me what type of visit you need - a general checkup, follow-up, or something specific?", latency: 920 },
  { role: "user" as const, content: "Just a general checkup, please." },
  { role: "agent" as const, content: "Dr. Smith has openings this Thursday at 2pm and Friday at 10am. Which works better for you?", latency: 850 },
]

// Waveform animation component
function Waveform({ active }: { active: boolean }) {
  return (
    <div className="flex items-center justify-center gap-[3px] h-8">
      {[...Array(5)].map((_, i) => (
        <div
          key={i}
          className={cn(
            "w-1 rounded-full bg-violet transition-all duration-150",
            active ? "wave-bar" : "h-1"
          )}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  )
}

// ─── Functions Panel ─────────────────────────────────────────────────────────

type FunctionLifecycle = "before" | "during" | "after"
type FunctionType = "webhook" | "crm" | "sms" | "email" | "booking" | "transfer" | "custom" | "zapier"

interface AgentFunction {
  id: string
  name: string
  trigger: string
  icon: LucideIcon
  iconBg: string
  badge?: string
  lifecycle: FunctionLifecycle
  enabled: boolean
  type: FunctionType
}

const FUNCTION_TYPE_OPTIONS: { id: FunctionType; label: string }[] = [
  { id: "webhook", label: "Webhook" },
  { id: "crm", label: "CRM Update" },
  { id: "sms", label: "Send SMS" },
  { id: "email", label: "Send Email" },
  { id: "booking", label: "Appointment Booking" },
  { id: "transfer", label: "Call Transfer" },
  { id: "custom", label: "Custom Code" },
  { id: "zapier", label: "Zapier / Make" },
]

const DURING_FILTERS = ["All", "CRM Update", "Appointment Booking", "Call Transfer", "Send SMS", "Webhook", "Custom"]

const ICON_BG: Record<FunctionType, string> = {
  webhook: "bg-violet/20",
  crm: "bg-blue-500/20",
  sms: "bg-green-500/20",
  email: "bg-amber-500/20",
  booking: "bg-green-500/20",
  transfer: "bg-red-500/20",
  custom: "bg-violet/20",
  zapier: "bg-orange-500/20",
}

const ICON_COLOR: Record<FunctionType, string> = {
  webhook: "text-violet",
  crm: "text-blue-400",
  sms: "text-green-400",
  email: "text-amber-400",
  booking: "text-green-400",
  transfer: "text-red-400",
  custom: "text-violet",
  zapier: "text-orange-400",
}

const TYPE_ICON: Record<FunctionType, LucideIcon> = {
  webhook: Globe,
  crm: RefreshCw,
  sms: MessageSquare,
  email: Mail,
  booking: CalendarCheck,
  transfer: PhoneForwarded,
  custom: Code,
  zapier: Zap,
}

// ── Add/Edit Function Modal ──────────────────────────────────────────────────
// ── Transfer Wizard (3-step) ──────────────────────────────────────────────────
type TransferDestination = { id: string; label: string; phone: string; type: "phone" | "sip" }

function TransferWizard({ onSave, onClose }: { onSave: (data: { name: string; trigger: string }) => void; onClose: () => void }) {
  // Constants first (before they're used)
  const triggerChips = ["asks for a human", "requests a manager", "mentions billing", "wants a refund"]
  const preChips = ["One moment...", "Let me connect you...", "Please hold briefly..."]
  const carriers = ["Twilio", "Vonage", "Telnyx", "Plivo", "AUTelecom", "Custom SIP"]
  const STEP_LABELS = ["Configure", "Handoff", "Testing"]

  const [step, setStep] = useState(1)
  // Step 1
  const [transferEnabled, setTransferEnabled] = useState(true)
  const [destinations, setDestinations] = useState<TransferDestination[]>([{ id: "d1", label: "", phone: "", type: "phone" }])
  const [transferMode, setTransferMode] = useState<"cold" | "warm">("warm")
  const [triggerText, setTriggerText] = useState("")
  // Step 2
  const [preTransferMsg, setPreTransferMsg] = useState("")
  const [holdMusic, setHoldMusic] = useState("Default Hold Tone")
  const [autoWhisper, setAutoWhisper] = useState(true)
  const [whisperManual, setWhisperManual] = useState("")
  const [fallback, setFallback] = useState("Retry once, then leave voicemail")
  const [carrier, setCarrier] = useState("AUTelecom")
  // Custom SIP state
  const [sipUri, setSipUri] = useState("")
  const [sipUsername, setSipUsername] = useState("")
  const [sipPassword, setSipPassword] = useState("")
  const [sipTransport, setSipTransport] = useState<"UDP" | "TCP" | "TLS">("TLS")
  const [sipShowPassword, setSipShowPassword] = useState(false)
  const [sipHeaders, setSipHeaders] = useState<{ id: string; key: string; value: string }[]>([])
  const [testingConnection, setTestingConnection] = useState(false)
  const [connectionSteps, setConnectionSteps] = useState<{ label: string; status: "pending" | "loading" | "done" | "failed" }[]>([])
  // Step 3
  const [testInput, setTestInput] = useState("")
  const [testSteps, setTestSteps] = useState<{ label: string; status: "pending" | "loading" | "done" }[]>([])
  const [testing, setTesting] = useState(false)
  const [metrics, setMetrics] = useState({ successRate: "—", handleTime: "—", fallbackRate: "—" })

  const addDestination = () =>
    setDestinations((prev) => [...prev, { id: `d_${Date.now()}`, label: "", phone: "", type: "phone" }])
  const removeDestination = (id: string) =>
    setDestinations((prev) => prev.filter((d) => d.id !== id))
  const updateDestination = (id: string, field: keyof TransferDestination, value: string) =>
    setDestinations((prev) => prev.map((d) => d.id === id ? { ...d, [field]: value } : d))

  const runTest = () => {
    if (!testInput || testing) return
    setTesting(true)
    const steps: { label: string; status: "pending" | "loading" | "done" }[] = [
      { label: "Analyzing transcript for trigger match...", status: "loading" },
      { label: `Trigger matched: "${testInput.slice(0, 28)}${testInput.length > 28 ? "..." : ""}"`, status: "pending" },
      { label: `Routing to: ${destinations[0]?.label || "Destination"} via ${transferMode === "warm" ? "Warm" : "Cold"} Transfer`, status: "pending" },
    ]
    setTestSteps(steps)
    steps.forEach((_, i) => {
      setTimeout(() => {
        setTestSteps((prev) => prev.map((s, j) => ({
          ...s,
          status: j < i ? "done" : j === i ? (i === steps.length - 1 ? "done" : "loading") : "pending",
        })))
        if (i === steps.length - 1) {
          setTesting(false)
          // Update metrics after test completes
          setMetrics({
            successRate: `${85 + Math.floor(Math.random() * 15)}%`,
            handleTime: `${42 + Math.floor(Math.random() * 28)}s`,
            fallbackRate: `${Math.floor(Math.random() * 8)}%`,
          })
        }
      }, (i + 1) * 900)
    })
  }

  const addSipHeader = () =>
    setSipHeaders((prev) => [...prev, { id: `h_${Date.now()}`, key: "", value: "" }])
  const removeSipHeader = (id: string) =>
    setSipHeaders((prev) => prev.filter((h) => h.id !== id))
  const updateSipHeader = (id: string, field: "key" | "value", value: string) =>
    setSipHeaders((prev) => prev.map((h) => h.id === id ? { ...h, [field]: value } : h))

  const testSipConnection = () => {
    if (testingConnection) return
    setTestingConnection(true)
    const steps: { label: string; status: "pending" | "loading" | "done" | "failed" }[] = [
      { label: "Resolving SIP endpoint...", status: "loading" },
      { label: "Sending OPTIONS ping...", status: "pending" },
      { label: "Connection successful \u2014 204ms response", status: "pending" },
    ]
    setConnectionSteps(steps)
    steps.forEach((_, i) => {
      setTimeout(() => {
        setConnectionSteps((prev) =>
          prev.map((s, j) => ({
            ...s,
            status: j < i ? "done" : j === i ? (Math.random() > 0.15 ? (i === steps.length - 1 ? "done" : "loading") : "failed") : "pending",
          }))
        )
        if (i === steps.length - 1) setTestingConnection(false)
      }, (i + 1) * 800)
    })
  }

  return (
    <>
      {/* Step progress */}
      <div className="px-6 py-3 border-b border-border">
        <div className="flex items-center justify-between">
          {STEP_LABELS.map((label, i) => {
            const s = i + 1
            const isActive = step === s
            const isDone = step > s
            return (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-all",
                    isDone ? "bg-violet text-white" : isActive ? "bg-violet text-white" : "bg-muted border border-border text-muted-foreground"
                  )}>
                    {isDone ? <CheckCircle2 size={11} /> : s}
                  </div>
                  <span className={cn("text-xs font-medium", isActive ? "text-foreground" : "text-muted-foreground")}>{label}</span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className={cn("flex-1 h-px mx-2", step > s ? "bg-violet/50" : "bg-border")} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Body */}
      <div className="px-6 py-4 space-y-4 max-h-[55vh] overflow-y-auto">

        {/* ── Step 1: Configure ── */}
        {step === 1 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-foreground">Configure Call Transfer</p>

            {/* Enable toggle */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground">Enable Call Transfer for this agent</span>
              <Switch checked={transferEnabled} onCheckedChange={setTransferEnabled} />
            </div>

            {!transferEnabled && (
              <div className="px-3 py-2 rounded-lg bg-muted border border-border text-xs text-muted-foreground">
                Transfer is disabled. Enable to configure.
              </div>
            )}

            {transferEnabled && (
              <>
                {/* Destinations */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-2 block">Transfer Destinations</label>
                  <div className="space-y-2">
                    {destinations.map((d) => (
                      <div key={d.id} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/40 border border-border">
                        <input
                          value={d.label}
                          onChange={(e) => updateDestination(d.id, "label", e.target.value)}
                          placeholder="Label (e.g. Sales Team)"
                          className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                        />
                        <input
                          value={d.phone}
                          onChange={(e) => updateDestination(d.id, "phone", e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                        />
                        <div className="flex gap-0.5 p-0.5 bg-background border border-border rounded-md">
                          {(["phone", "sip"] as const).map((t) => (
                            <button
                              key={t}
                              onClick={() => updateDestination(d.id, "type", t)}
                              className={cn(
                                "px-1.5 py-0.5 rounded text-[10px] font-medium transition-all",
                                d.type === t ? "bg-violet text-white" : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {t === "phone" ? "Phone" : "SIP"}
                            </button>
                          ))}
                        </div>
                        <button
                          onClick={() => removeDestination(d.id)}
                          className="p-1 rounded text-muted-foreground hover:text-red-400 transition-colors shrink-0"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={addDestination}
                    className="mt-2 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-violet/30 text-violet text-xs font-medium hover:bg-violet/5 transition-colors"
                  >
                    <Plus size={12} /> Add Destination
                  </button>
                </div>

                {/* Transfer Mode */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-2 block">Transfer Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { id: "cold", title: "Cold Transfer", desc: "AI disconnects immediately. Caller is sent directly with no summary.", badge: "Faster" },
                      { id: "warm", title: "Warm Transfer", desc: "AI places caller on hold, briefs the agent, then bridges the connection.", badge: "Recommended" },
                    ] as const).map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setTransferMode(m.id)}
                        className={cn(
                          "p-3 rounded-xl border text-left transition-all",
                          transferMode === m.id ? "border-violet bg-violet/[0.08]" : "border-border bg-muted/40 hover:border-border/80"
                        )}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <PhoneForwarded size={12} className={transferMode === m.id ? "text-violet" : "text-muted-foreground"} />
                          <span className="text-xs font-semibold text-foreground">{m.title}</span>
                          <span className={cn(
                            "ml-auto text-[9px] px-1.5 py-0.5 rounded-full font-medium",
                            m.badge === "Recommended" ? "bg-violet/15 text-violet" : "bg-muted text-muted-foreground border border-border"
                          )}>{m.badge}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">{m.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Trigger instructions */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block">When should the agent transfer?</label>
                  <textarea
                    value={triggerText}
                    onChange={(e) => setTriggerText(e.target.value)}
                    rows={3}
                    placeholder="e.g. Transfer if the user asks for a refund, requests a manager, or mentions billing issues."
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                  />
                  <div className="flex gap-1.5 mt-1.5 flex-wrap">
                    {triggerChips.map((c) => (
                      <button
                        key={c}
                        onClick={() => setTriggerText((s) => s ? `${s}, ${c}` : c)}
                        className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Step 2: Handoff ── */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-foreground">Handoff Behavior</p>

            {/* Pre-transfer message */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">What does the agent say before transferring?</label>
              <textarea
                value={preTransferMsg}
                onChange={(e) => setPreTransferMsg(e.target.value)}
                rows={2}
                  placeholder={"e.g. One moment, I\u2019ll connect you with a specialist who can help."}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
              />
              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                {preChips.map((c) => (
                  <button
                    key={c}
                    onClick={() => setPreTransferMsg(c)}
                    className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Hold Music */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">
                Hold music while connecting
                {transferMode === "cold" && <span className="ml-1 text-muted-foreground/50">(Warm Transfer only)</span>}
              </label>
              <select
                value={holdMusic}
                onChange={(e) => setHoldMusic(e.target.value)}
                disabled={transferMode === "cold"}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors disabled:opacity-40"
              >
                {["None", "Default Hold Tone", "Office Ambience", "Soft Jazz", "Custom URL"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </div>

            {/* Whisper (warm only) */}
            {transferMode === "warm" && (
              <div className="space-y-2.5">
                {/* Label + subtitle */}
                <div>
                  <label className="text-xs font-medium text-foreground block mb-0.5">Agent Briefing (Whisper)</label>
                  <p className="text-xs text-muted-foreground leading-relaxed">The agent automatically summarizes the call for your team member before bridging. The caller cannot hear this.</p>
                </div>

                {/* Toggle */}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-foreground">Auto-generate whisper from live transcript</span>
                  <Switch checked={autoWhisper} onCheckedChange={setAutoWhisper} />
                </div>

                {/* Auto: read-only preview card */}
                {autoWhisper ? (
                  <div className="rounded-lg bg-muted/40 border border-border p-3 space-y-2">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Live Preview</p>
                    <p className="text-xs text-foreground italic leading-relaxed">
                      {"Caller\u2019s name is Sarah. She\u2019s been asking about a refund for a recent order and has confirmed her account details. She\u2019s frustrated \u2014 recommend leading with an apology. Transfer reason: billing dispute."}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {"\u24d8 Generated in real-time from the call transcript. Updated continuously until the moment of transfer."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {/* Warning chip */}
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/[0.07] border border-amber-500/20">
                      <AlertCircle size={11} className="text-amber-400 shrink-0" />
                      <p className="text-[10px] text-amber-400/90">Manual whispers are static \u2014 they won\u2019t reflect what was actually discussed on the call.</p>
                    </div>
                    {/* Manual textarea */}
                    <textarea
                      value={whisperManual}
                      onChange={(e) => setWhisperManual(e.target.value)}
                      rows={2}
                      placeholder={"e.g. \u201cCaller needs help with billing. Please assist.\u201d"}
                      className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Fallback */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">If the destination is busy or unreachable</label>
              <select
                value={fallback}
                onChange={(e) => setFallback(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
              >
                {[
                  "Retry once, then leave voicemail",
                  "Inform caller and end call",
                  "Try next destination in list",
                  "Transfer to voicemail directly",
                ].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>

            {/* Carrier */}
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Carrier / Provider</p>
              <div className="flex flex-wrap gap-1.5">
                {carriers.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCarrier(c)}
                    className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium border transition-all",
                      carrier === c
                        ? "bg-violet border-violet text-white"
                        : c === "AUTelecom"
                        ? "bg-muted border-violet/40 text-foreground hover:border-violet/60"
                        : "bg-muted border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {c === "AUTelecom" ? `★ ${c}` : c}
                  </button>
                ))}
              </div>

              {/* Custom SIP Expansion Panel */}
              {carrier === "Custom SIP" && (
                <div className="mt-3 p-4 rounded-xl bg-muted/40 border border-border space-y-3">
                  {/* SIP URI */}
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">SIP URI</label>
                    <input
                      type="text"
                      value={sipUri}
                      onChange={(e) => setSipUri(e.target.value)}
                      placeholder="sip:agent@your-pbx.yourdomain.com"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">Must be in standard SIP URI format. Supports TLS and UDP transport.</p>
                  </div>

                  {/* Authentication */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-medium text-foreground block mb-1.5">Username</label>
                      <input
                        type="text"
                        value={sipUsername}
                        onChange={(e) => setSipUsername(e.target.value)}
                        placeholder="sip-username"
                        className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-foreground block mb-1.5">Password</label>
                      <div className="relative">
                        <input
                          type={sipShowPassword ? "text" : "password"}
                          value={sipPassword}
                          onChange={(e) => setSipPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors pr-8"
                        />
                        <button
                          onClick={() => setSipShowPassword(!sipShowPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {sipShowPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Transport Protocol */}
                  <div>
                    <label className="text-xs font-medium text-foreground block mb-1.5">Transport Protocol</label>
                    <div className="flex gap-1">
                      {(["UDP", "TCP", "TLS"] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setSipTransport(t)}
                          className={cn(
                            "flex-1 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-all",
                            sipTransport === t
                              ? "bg-violet border-violet text-white"
                              : "bg-muted border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {t === "TLS" ? "🔒 TLS" : t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SIP Headers (Optional) — Collapsible */}
                  <div className="border-t border-border pt-3">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-foreground">SIP Headers (Optional)</label>
                      <button
                        onClick={addSipHeader}
                        className="text-violet text-xs font-medium hover:text-violet/80 transition-colors flex items-center gap-0.5"
                      >
                        <Plus size={12} /> Add Header
                      </button>
                    </div>
                    {sipHeaders.length > 0 && (
                      <div className="space-y-1.5">
                        {sipHeaders.map((h) => (
                          <div key={h.id} className="flex gap-1.5 items-center">
                            <input
                              type="text"
                              value={h.key}
                              onChange={(e) => updateSipHeader(h.id, "key", e.target.value)}
                              placeholder="X-Custom-Header"
                              className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                            />
                            <input
                              type="text"
                              value={h.value}
                              onChange={(e) => updateSipHeader(h.id, "value", e.target.value)}
                              placeholder="your-value"
                              className="flex-1 min-w-0 px-2 py-1.5 rounded-md bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                            />
                            <button
                              onClick={() => removeSipHeader(h.id)}
                              className="p-1 rounded-md text-muted-foreground hover:text-red-400 transition-colors shrink-0"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Test Connection */}
                  <button
                    onClick={testSipConnection}
                    disabled={testingConnection || !sipUri}
                    className="w-full px-3 py-2 rounded-lg border border-border text-muted-foreground hover:border-violet/50 hover:text-violet text-xs font-medium transition-all disabled:opacity-40"
                  >
                    Test Connection
                  </button>

                  {/* Connection test steps */}
                  {connectionSteps.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-border">
                      {connectionSteps.map((s, i) => (
                        <div key={i} className="flex items-center gap-2">
                          {s.status === "done"
                            ? <CheckCircle2 size={12} className="text-violet shrink-0" />
                            : s.status === "loading"
                            ? <Loader2 size={12} className="text-violet animate-spin shrink-0" />
                            : s.status === "failed"
                            ? <AlertCircle size={12} className="text-red-400 shrink-0" />
                            : <span className="w-2.5 h-2.5 rounded-full border border-border inline-block shrink-0" />}
                          <span className={cn(
                            "text-xs",
                            s.status === "done" || s.status === "loading" ? "text-foreground" : s.status === "failed" ? "text-red-400" : "text-muted-foreground"
                          )}>{s.label}</span>
                        </div>
                      ))}
                      {connectionSteps[connectionSteps.length - 1]?.status === "failed" && (
                        <p className="text-xs text-red-400 mt-1.5">Unreachable. Check URI and credentials.</p>
                      )}
                    </div>
                  )}

                  {/* Provider note */}
                  <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-violet/[0.06] border border-violet/20">
                    <span className="text-violet text-xs mt-0.5">ⓘ</span>
                    <p className="text-xs text-violet/80">AUTelecom natively supports Custom SIP routing. Contact support@auteleco.com to whitelist your endpoint.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Step 3: Testing ── */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-foreground">Test &amp; Monitor</p>

            {/* Simulator */}
            <div className="rounded-xl bg-muted/40 border border-border p-4 space-y-3">
              <p className="text-xs font-medium text-foreground">Test Transfer Trigger</p>
              <div className="flex gap-2">
                <input
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                  placeholder="Simulate a caller saying..."
                  className="flex-1 px-3 py-2 rounded-lg bg-background border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                />
                <button
                  onClick={runTest}
                  disabled={!testInput || testing}
                  className="px-3 py-2 rounded-lg bg-violet text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                >
                  Run Test →
                </button>
              </div>
              {testSteps.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {testSteps.map((s, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {s.status === "done"
                        ? <CheckCircle2 size={11} className="text-violet shrink-0" />
                        : s.status === "loading"
                        ? <Loader2 size={11} className="text-violet animate-spin shrink-0" />
                        : <span className="w-2.5 h-2.5 rounded-full border border-border inline-block shrink-0" />}
                      <span className={cn("text-xs", s.status === "done" ? "text-foreground" : s.status === "loading" ? "text-foreground" : "text-muted-foreground")}>{s.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "Transfer Success Rate", value: metrics.successRate, sub: metrics.successRate === "—" ? "No calls yet" : "From test run" },
                { label: "Avg Handle Time", value: metrics.handleTime, sub: metrics.handleTime === "—" ? "No calls yet" : "From test run" },
                { label: "Fallback Rate", value: metrics.fallbackRate, sub: metrics.fallbackRate === "—" ? "No calls yet" : "From test run" },
              ].map((m) => (
                <div key={m.label} className="bg-muted/30 border border-border rounded-lg p-3 text-center">
                  <p className="text-lg font-bold text-foreground">{m.value}</p>
                  <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{m.label}</p>
                  <p className="text-[9px] text-muted-foreground/60 mt-0.5">{m.sub}</p>
                </div>
              ))}
            </div>

            {/* Error notice */}
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-amber-500/[0.06] border border-amber-500/20">
              <AlertCircle size={13} className="text-amber-400 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-400/80">Configure a fallback in Step 2 to avoid dropped transfers when destinations are unreachable.</p>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-border flex items-center justify-between gap-2">
        <div>
          {step === 1 && (
            <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              Cancel
            </button>
          )}
          {step > 1 && (
            <button onClick={() => setStep((s) => s - 1)} className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              ← Back
            </button>
          )}
        </div>
        <div>
          {step < 3 && (
            <button
              onClick={() => setStep((s) => s + 1)}
              className="px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {step === 1 ? "Next: Handoff →" : "Next: Testing →"}
            </button>
          )}
          {step === 3 && (
            <button
              onClick={() => onSave({ name: "Call Transfer", trigger: triggerText || "When caller requests transfer" })}
              className="px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Save Transfer
            </button>
          )}
        </div>
      </div>
    </>
  )
}

// ── Function Form Modal ───────────────────────────────────────────────────────
function FunctionFormModal({
  open,
  onClose,
  editFn,
  onSave,
}: {
  open: boolean
  onClose: () => void
  editFn: AgentFunction | null
  onSave: (fn: AgentFunction) => void
}) {
  const [name, setName] = useState(editFn?.name ?? "")
  const [type, setType] = useState<FunctionType>(editFn?.type ?? "webhook")
  const [trigger, setTrigger] = useState(editFn?.trigger ?? "")
  const [lifecycle, setLifecycle] = useState<FunctionLifecycle>(editFn?.lifecycle ?? "during")
  const [enabled, setEnabled] = useState(editFn?.enabled ?? true)
  // Webhook state
  const [webhookUrl, setWebhookUrl] = useState("")
  const [webhookMethod, setWebhookMethod] = useState<"GET" | "POST" | "PUT" | "PATCH" | "DELETE">("POST")
  const [webhookBody, setWebhookBody] = useState("")
  const [webhookHeaders, setWebhookHeaders] = useState<{ key: string; value: string }[]>([{ key: "", value: "" }])
  const [webhookTestResponse, setWebhookTestResponse] = useState<string | null>(null)

  // SMS state
  const [smsMessage, setSmsMessage] = useState("")
  const [smsFromNumber, setSmsFromNumber] = useState("")
  const [smsProvider, setSmsProvider] = useState("twilio")

  // Email state
  const [emailProvider, setEmailProvider] = useState("sendgrid")
  const [emailFrom, setEmailFrom] = useState("")
  const [emailTo, setEmailTo] = useState("{caller_email}")
  const [emailSubject, setEmailSubject] = useState("")
  const [emailBody, setEmailBody] = useState("")
  const [emailAttachment, setEmailAttachment] = useState(false)

  // CRM state
  const [crmProvider, setCrmProvider] = useState("hubspot")
  const [crmObject, setCrmObject] = useState("contact")
  const [crmAction, setCrmAction] = useState("update")
  const [crmFieldMappings, setCrmFieldMappings] = useState<{ crmField: string; source: string }[]>([{ crmField: "", source: "" }])
  const [crmRecordLookup, setCrmRecordLookup] = useState(false)
  const [crmLookupField, setCrmLookupField] = useState("email")
  const [crmConnected, setCrmConnected] = useState(false)

  // Booking state
  const [bookingCalendar, setBookingCalendar] = useState("google")
  const [bookingConnected, setBookingConnected] = useState(false)
  const [bookingDuration, setBookingDuration] = useState(30)
  const [bookingTeamMember, setBookingTeamMember] = useState("")
  const [bookingCalendars, setBookingCalendars] = useState<string[]>(["Primary Calendar"])
  const [bookingConfirmationMsg, setBookingConfirmationMsg] = useState("Your appointment is confirmed for {appointment_time}.")
  const [bookingSendEmail, setBookingSendEmail] = useState(true)
  const [bookingSendSms, setBookingSendSms] = useState(true)

  // Zapier/Make state
  const [zapierPlatform, setZapierPlatform] = useState<"zapier" | "make" | "n8n">("zapier")
  const [zapierHookUrl, setZapierHookUrl] = useState("")
  const [zapierDataFields, setZapierDataFields] = useState({
    caller_number: true,
    call_duration: true,
    transcript: false,
    summary: true,
    sentiment: false,
  })

  useEffect(() => {
    if (editFn) {
      setName(editFn.name)
      setType(editFn.type)
      setTrigger(editFn.trigger)
      setLifecycle(editFn.lifecycle)
      setEnabled(editFn.enabled)
    } else {
      setName("")
      setType("webhook")
      setTrigger("")
      setLifecycle("during")
      setEnabled(true)
    }
  }, [editFn, open])

  if (!open) return null

  const handleSave = () => {
    const Icon = TYPE_ICON[type]
    onSave({
      id: editFn?.id ?? `fn_${Date.now()}`,
      name: name || "Untitled Function",
      trigger: trigger || "Manually triggered",
      icon: Icon,
      iconBg: ICON_BG[type],
      badge: FUNCTION_TYPE_OPTIONS.find((o) => o.id === type)?.label,
      lifecycle,
      enabled,
      type,
    })
    onClose()
  }

  const handleTransferSave = (data: { name: string; trigger: string }) => {
    onSave({
      id: editFn?.id ?? `fn_${Date.now()}`,
      name: data.name,
      trigger: data.trigger,
      icon: PhoneForwarded,
      iconBg: ICON_BG["transfer"],
      badge: "Call Transfer",
      lifecycle,
      enabled: true,
      type: "transfer",
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[520px] bg-card border border-border rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between shrink-0">
          <h3 className="text-base font-semibold text-foreground">
            {editFn ? "Edit Function" : "Add Function"}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Transfer wizard takes over the full modal body + footer */}
        {type === "transfer" && !editFn && (
          <TransferWizard onSave={handleTransferSave} onClose={onClose} />
        )}

        {/* Standard form (non-transfer) */}
        {(type !== "transfer" || editFn) && (
          <>
            <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">
              {/* Function Name */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Function Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Book Appointment"
                  className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                />
              </div>

              {/* Function Type */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-2 block">Function Type</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {FUNCTION_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setType(opt.id)}
                      className={cn(
                        "px-2 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150 text-center",
                        type === opt.id
                          ? "bg-violet border-violet text-white"
                          : "bg-muted/50 border-border text-muted-foreground hover:border-white/20 hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Type-specific fields */}
              {type === "webhook" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">URL</label>
                    <input
                      type="text"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      placeholder="https://your-endpoint.com/webhook"
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Method</label>
                    <div className="flex gap-1">
                      {(["GET", "POST", "PUT", "PATCH", "DELETE"] as const).map((m) => (
                        <button
                          key={m}
                          onClick={() => setWebhookMethod(m)}
                          className={cn(
                            "px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium border transition-all",
                            webhookMethod === m ? "bg-violet border-violet text-white" : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                  {webhookMethod !== "GET" && (
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Request Body (JSON)</label>
                      <textarea
                        value={webhookBody}
                        onChange={(e) => setWebhookBody(e.target.value)}
                        rows={4}
                        placeholder={'{\n  "caller": "{caller_number}",\n  "summary": "{call_summary}"\n}'}
                        className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none font-mono"
                      />
                      <div className="flex gap-1.5 mt-1.5 flex-wrap">
                        {["{caller_number}", "{call_summary}", "{transcript}"].map((v) => (
                          <button
                            key={v}
                            onClick={() => setWebhookBody((s) => s + v)}
                            className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Headers</label>
                      <button
                        onClick={() => setWebhookHeaders([...webhookHeaders, { key: "", value: "" }])}
                        className="text-[10px] text-violet hover:underline"
                      >
                        + Add Header
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {webhookHeaders.map((h, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            type="text"
                            value={h.key}
                            onChange={(e) => {
                              const updated = [...webhookHeaders]
                              updated[i].key = e.target.value
                              setWebhookHeaders(updated)
                            }}
                            placeholder="Header Name"
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50"
                          />
                          <input
                            type="text"
                            value={h.value}
                            onChange={(e) => {
                              const updated = [...webhookHeaders]
                              updated[i].value = e.target.value
                              setWebhookHeaders(updated)
                            }}
                            placeholder="Value"
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50"
                          />
                          {webhookHeaders.length > 1 && (
                            <button
                              onClick={() => setWebhookHeaders(webhookHeaders.filter((_, idx) => idx !== i))}
                              className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setWebhookTestResponse('{"status": "ok", "received": true}')}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Test Webhook
                    </button>
                    {webhookTestResponse && (
                      <span className="text-[10px] text-green-500 font-medium">200 OK</span>
                    )}
                  </div>
                  {webhookTestResponse && (
                    <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                      <p className="text-[10px] text-muted-foreground mb-1">Response:</p>
                      <pre className="text-xs font-mono text-foreground overflow-x-auto">{webhookTestResponse}</pre>
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground">
                    Response will be available as <span className="font-mono text-violet">{"{webhook_response}"}</span> in subsequent actions.
                  </p>
                </div>
              )}

              {type === "booking" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Calendar Integration</label>
                    <div className="flex gap-2">
                      <select
                        value={bookingCalendar}
                        onChange={(e) => setBookingCalendar(e.target.value)}
                        className="flex-1 px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      >
                        <option value="google">Google Calendar</option>
                        <option value="calendly">Calendly</option>
                        <option value="cal">Cal.com</option>
                        <option value="outlook">Outlook</option>
                        <option value="custom">Custom API</option>
                      </select>
                      <button
                        onClick={() => setBookingConnected(!bookingConnected)}
                        className={cn(
                          "px-3 py-2 rounded-lg text-xs font-medium border transition-colors shrink-0",
                          bookingConnected
                            ? "bg-green-500/10 border-green-500/30 text-green-500"
                            : "bg-muted border-border text-foreground hover:border-violet/40"
                        )}
                      >
                        {bookingConnected ? "Connected" : "Connect"}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Duration</label>
                    <div className="flex gap-1.5">
                      {[15, 30, 45, 60].map((d) => (
                        <button
                          key={d}
                          onClick={() => setBookingDuration(d)}
                          className={cn(
                            "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                            bookingDuration === d
                              ? "bg-violet border-violet text-white"
                              : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {d} min
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Team Member</label>
                    <select
                      value={bookingTeamMember}
                      onChange={(e) => setBookingTeamMember(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                    >
                      <option value="">Any available</option>
                      <option value="john">John Smith</option>
                      <option value="sarah">Sarah Johnson</option>
                      <option value="mike">Mike Wilson</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Available Calendars</label>
                    <div className="space-y-1.5">
                      {["Primary Calendar", "Work Calendar", "Team Events"].map((cal) => (
                        <label key={cal} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bookingCalendars.includes(cal)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setBookingCalendars([...bookingCalendars, cal])
                              } else {
                                setBookingCalendars(bookingCalendars.filter((c) => c !== cal))
                              }
                            }}
                            className="w-3.5 h-3.5 rounded accent-violet cursor-pointer"
                          />
                          <span className="text-xs text-foreground">{cal}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Confirmation Message</label>
                    <textarea
                      value={bookingConfirmationMsg}
                      onChange={(e) => setBookingConfirmationMsg(e.target.value)}
                      rows={2}
                      placeholder="Your appointment is confirmed for {appointment_time}."
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                    />
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {["{caller_name}", "{appointment_time}", "{team_member}", "{location}"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setBookingConfirmationMsg((s) => s + " " + v)}
                          className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-foreground">Send confirmation email</span>
                      <Switch checked={bookingSendEmail} onCheckedChange={setBookingSendEmail} />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-foreground">Send confirmation SMS</span>
                      <Switch checked={bookingSendSms} onCheckedChange={setBookingSendSms} />
                    </div>
                  </div>
                </div>
              )}

              {type === "sms" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Provider</label>
                    <div className="flex gap-1.5">
                      {[
                        { id: "twilio", label: "Twilio" },
                        { id: "vonage", label: "Vonage" },
                        { id: "plivo", label: "Plivo" },
                      ].map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setSmsProvider(p.id)}
                          className={cn(
                            "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                            smsProvider === p.id
                              ? "bg-violet border-violet text-white"
                              : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">From Number</label>
                    <select
                      value={smsFromNumber}
                      onChange={(e) => setSmsFromNumber(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                    >
                      <option value="">Select a number...</option>
                      <option value="+1-555-0123">+1 (555) 012-3456 - Sales Line</option>
                      <option value="+1-555-0124">+1 (555) 012-4567 - Support Line</option>
                      <option value="+1-800-555">+1 (800) 555-0100 - Toll-Free</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">To</label>
                    <div className="px-3 py-2 rounded-lg bg-muted/50 border border-border">
                      <span className="text-xs text-violet font-mono bg-violet/10 px-1.5 py-0.5 rounded">{"{caller_number}"}</span>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Message Template</label>
                      <span
                        className={cn(
                          "text-[10px] font-medium",
                          smsMessage.length <= 140
                            ? "text-green-500"
                            : smsMessage.length <= 160
                              ? "text-yellow-500"
                              : "text-red-500"
                        )}
                      >
                        {smsMessage.length}/160
                      </span>
                    </div>
                    <textarea
                      value={smsMessage}
                      onChange={(e) => setSmsMessage(e.target.value)}
                      rows={3}
                      placeholder="Hi {caller_name}, your appointment is confirmed for {appointment_time}."
                      className={cn(
                        "w-full px-3 py-2.5 rounded-lg bg-muted border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none transition-colors resize-none",
                        smsMessage.length > 160
                          ? "border-red-500/50 focus:border-red-500"
                          : "border-border focus:border-violet/50"
                      )}
                    />
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {["{caller_name}", "{appointment_time}", "{agent_name}", "{confirmation_code}"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setSmsMessage((s) => s + v)}
                          className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    {smsMessage.length > 160 && (
                      <p className="text-[10px] text-red-500 mt-1.5">
                        Message exceeds 160 characters and will be split into multiple SMS segments.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {type === "crm" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">CRM Platform</label>
                    <div className="flex gap-2">
                      <select
                        value={crmProvider}
                        onChange={(e) => setCrmProvider(e.target.value)}
                        className="flex-1 px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      >
                        <option value="hubspot">HubSpot</option>
                        <option value="salesforce">Salesforce</option>
                        <option value="zoho">Zoho CRM</option>
                        <option value="pipedrive">Pipedrive</option>
                        <option value="custom">Custom API</option>
                      </select>
                      <button
                        onClick={() => setCrmConnected(!crmConnected)}
                        className={cn(
                          "px-3 py-2 rounded-lg text-xs font-medium border transition-colors shrink-0",
                          crmConnected
                            ? "bg-green-500/10 border-green-500/30 text-green-500"
                            : "bg-muted border-border text-foreground hover:border-violet/40"
                        )}
                      >
                        {crmConnected ? "Connected" : "Connect"}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Object</label>
                      <select
                        value={crmObject}
                        onChange={(e) => setCrmObject(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      >
                        <option value="contact">Contact</option>
                        <option value="lead">Lead</option>
                        <option value="deal">Deal / Opportunity</option>
                        <option value="company">Company</option>
                        <option value="custom">Custom Object</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Action</label>
                      <select
                        value={crmAction}
                        onChange={(e) => setCrmAction(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      >
                        <option value="create">Create New</option>
                        <option value="update">Update Existing</option>
                        <option value="upsert">Upsert (Create or Update)</option>
                      </select>
                    </div>
                  </div>
                  {(crmAction === "update" || crmAction === "upsert") && (
                    <div className="p-3 rounded-lg bg-muted/50 border border-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-foreground">Record Lookup</span>
                        <Switch checked={crmRecordLookup} onCheckedChange={setCrmRecordLookup} />
                      </div>
                      {crmRecordLookup && (
                        <div>
                          <label className="text-[10px] text-muted-foreground mb-1 block">Lookup Field</label>
                          <select
                            value={crmLookupField}
                            onChange={(e) => setCrmLookupField(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                          >
                            <option value="email">Email</option>
                            <option value="phone">Phone Number</option>
                            <option value="id">Record ID</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Field Mapping</label>
                      <button
                        onClick={() => setCrmFieldMappings([...crmFieldMappings, { crmField: "", source: "" }])}
                        className="text-[10px] text-violet hover:underline"
                      >
                        + Add Field
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {crmFieldMappings.map((m, i) => (
                        <div key={i} className="flex gap-2 items-center">
                          <select
                            value={m.crmField}
                            onChange={(e) => {
                              const updated = [...crmFieldMappings]
                              updated[i].crmField = e.target.value
                              setCrmFieldMappings(updated)
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground focus:outline-none focus:border-violet/50"
                          >
                            <option value="">CRM Field...</option>
                            <option value="first_name">First Name</option>
                            <option value="last_name">Last Name</option>
                            <option value="email">Email</option>
                            <option value="phone">Phone</option>
                            <option value="company">Company</option>
                            <option value="notes">Notes</option>
                          </select>
                          <span className="text-muted-foreground text-xs">=</span>
                          <select
                            value={m.source}
                            onChange={(e) => {
                              const updated = [...crmFieldMappings]
                              updated[i].source = e.target.value
                              setCrmFieldMappings(updated)
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg bg-muted border border-border text-xs text-foreground focus:outline-none focus:border-violet/50"
                          >
                            <option value="">Source...</option>
                            <option value="{caller_name}">{"{caller_name}"}</option>
                            <option value="{caller_number}">{"{caller_number}"}</option>
                            <option value="{caller_email}">{"{caller_email}"}</option>
                            <option value="{call_summary}">{"{call_summary}"}</option>
                            <option value="{custom_field}">{"{custom_field}"}</option>
                          </select>
                          {crmFieldMappings.length > 1 && (
                            <button
                              onClick={() => setCrmFieldMappings(crmFieldMappings.filter((_, idx) => idx !== i))}
                              className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Email fields */}
              {type === "email" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Email Provider</label>
                    <div className="flex gap-1.5">
                      {[
                        { id: "sendgrid", label: "SendGrid" },
                        { id: "mailgun", label: "Mailgun" },
                        { id: "ses", label: "Amazon SES" },
                        { id: "smtp", label: "SMTP" },
                      ].map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setEmailProvider(p.id)}
                          className={cn(
                            "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                            emailProvider === p.id
                              ? "bg-violet border-violet text-white"
                              : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">From</label>
                      <input
                        type="email"
                        value={emailFrom}
                        onChange={(e) => setEmailFrom(e.target.value)}
                        placeholder="noreply@company.com"
                        className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1.5 block">To</label>
                      <input
                        type="text"
                        value={emailTo}
                        onChange={(e) => setEmailTo(e.target.value)}
                        placeholder="{caller_email}"
                        className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Subject</label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Your appointment confirmation - {appointment_time}"
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
                    />
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {["{caller_name}", "{appointment_time}", "{agent_name}"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setEmailSubject((s) => s + " " + v)}
                          className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Body</label>
                    <textarea
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      rows={5}
                      placeholder={"Hi {caller_name},\n\nYour appointment has been confirmed for {appointment_time}.\n\nBest regards,\n{agent_name}"}
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                    />
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {["{caller_name}", "{caller_email}", "{appointment_time}", "{call_summary}", "{transcript}"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setEmailBody((s) => s + v)}
                          className="text-[10px] font-mono text-violet bg-violet/10 border border-violet/20 px-1.5 py-0.5 rounded hover:bg-violet/20 transition-colors"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-foreground">Allow attachments</span>
                    <Switch checked={emailAttachment} onCheckedChange={setEmailAttachment} />
                  </div>
                  {emailAttachment && (
                    <p className="text-[10px] text-muted-foreground">
                      Attachments can be added dynamically using the <span className="font-mono text-violet">{"{attachment_url}"}</span> variable.
                    </p>
                  )}
                </div>
              )}

              {/* Zapier / Make fields */}
              {type === "zapier" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Platform</label>
                    <div className="flex gap-1.5">
                      {[
                        { id: "zapier", label: "Zapier" },
                        { id: "make", label: "Make" },
                        { id: "n8n", label: "n8n" },
                      ].map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setZapierPlatform(p.id as typeof zapierPlatform)}
                          className={cn(
                            "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                            zapierPlatform === p.id
                              ? "bg-violet border-violet text-white"
                              : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Webhook URL</label>
                    <input
                      type="text"
                      value={zapierHookUrl}
                      onChange={(e) => setZapierHookUrl(e.target.value)}
                      placeholder={`https://hooks.${zapierPlatform === "zapier" ? "zapier.com" : zapierPlatform === "make" ? "make.com" : "n8n.io"}/...`}
                      className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Data to Send</label>
                    <div className="space-y-1.5">
                      {[
                        { key: "caller_number", label: "Caller Phone Number" },
                        { key: "call_duration", label: "Call Duration" },
                        { key: "transcript", label: "Full Transcript" },
                        { key: "summary", label: "Call Summary" },
                        { key: "sentiment", label: "Sentiment Analysis" },
                      ].map((field) => (
                        <label key={field.key} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={zapierDataFields[field.key as keyof typeof zapierDataFields]}
                            onChange={(e) =>
                              setZapierDataFields({
                                ...zapierDataFields,
                                [field.key]: e.target.checked,
                              })
                            }
                            className="w-3.5 h-3.5 rounded accent-violet cursor-pointer"
                          />
                          <span className="text-xs text-foreground">{field.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Test Connection
                    </button>
                    <a
                      href={`https://${zapierPlatform === "zapier" ? "zapier.com" : zapierPlatform === "make" ? "make.com" : "n8n.io"}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-violet hover:underline"
                    >
                      Open {zapierPlatform === "zapier" ? "Zapier" : zapierPlatform === "make" ? "Make" : "n8n"} Templates
                    </a>
                  </div>
                </div>
              )}

              {/* Trigger condition */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Trigger Condition</label>
                <textarea
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  rows={2}
                  placeholder={"Describe when this function should fire \u2014 e.g. \u2018when the caller confirms their appointment\u2019"}
                  className="w-full px-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors resize-none"
                />
              </div>

              {/* Lifecycle */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">When does this run?</label>
                <div className="flex gap-1">
                  {([
                    { id: "before", label: "Before Call" },
                    { id: "during", label: "During Call" },
                    { id: "after", label: "After Call" },
                  ] as const).map((l) => (
                    <button
                      key={l.id}
                      onClick={() => setLifecycle(l.id)}
                      className={cn(
                        "flex-1 px-2 py-1.5 rounded-lg text-xs font-medium border transition-all",
                        lifecycle === l.id ? "bg-violet border-violet text-white" : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Enabled */}
              <div className="flex items-center justify-between">
                <span className="text-sm text-foreground">Enabled</span>
                <Switch checked={enabled} onCheckedChange={setEnabled} />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-border flex items-center justify-end gap-2 shrink-0">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Save Function
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── Function card ─────────────────────────────────────────────────────────────
function FunctionCard({
  fn,
  onToggle,
  onEdit,
  onDelete,
}: {
  fn: AgentFunction
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const Icon = fn.icon

  return (
    <div className="group relative flex items-center gap-3 p-4 rounded-xl bg-card border border-border/60 hover:border-violet/20 hover:shadow-[0_0_12px_rgba(124,58,237,0.06)] transition-all duration-200">
      {/* Icon square */}
      <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", fn.iconBg)}>
        <Icon size={16} className={ICON_COLOR[fn.type]} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-foreground truncate">{fn.name}</p>
          {fn.badge && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground border border-border/60 shrink-0">
              {fn.badge}
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 truncate">{fn.trigger}</p>
      </div>

      {/* Toggle + Menu */}
      <div className="flex items-center gap-2 shrink-0">
        <Switch
          checked={fn.enabled}
          onCheckedChange={onToggle}
        />

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <MoreHorizontal size={14} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-lg shadow-xl z-10 py-1 w-28">
              <button
                onClick={() => { onEdit(); setMenuOpen(false) }}
                className="w-full px-3 py-1.5 text-left text-xs text-foreground hover:bg-muted transition-colors"
              >
                Edit
              </button>
              <button
                onClick={() => setMenuOpen(false)}
                className="w-full px-3 py-1.5 text-left text-xs text-foreground hover:bg-muted transition-colors"
              >
                Duplicate
              </button>
              <button
                onClick={() => { onDelete(); setMenuOpen(false) }}
                className="w-full px-3 py-1.5 text-left text-xs text-red-400 hover:bg-red-500/5 transition-colors"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}



// ── Functions Panel (slide-over) ─────────────────────────────────────────────
const DEFAULT_FUNCTIONS: AgentFunction[] = [
  {
    id: "fn_before_1",
    name: "Fetch Patient Record",
    trigger: "Runs before call starts",
    icon: Database,
    iconBg: "bg-violet/20",
    lifecycle: "before",
    enabled: true,
    type: "webhook",
  },
  {
    id: "fn_during_1",
    name: "Book Appointment",
    trigger: "When caller confirms a time slot",
    icon: CalendarCheck,
    iconBg: "bg-green-500/20",
    badge: "Appointment Booking",
    lifecycle: "during",
    enabled: true,
    type: "booking",
  },
  {
    id: "fn_during_2",
    name: "Update CRM Lead",
    trigger: "When lead qualification is complete",
    icon: RefreshCw,
    iconBg: "bg-blue-500/20",
    badge: "CRM Update",
    lifecycle: "during",
    enabled: true,
    type: "crm",
  },
  {
    id: "fn_after_1",
    name: "Send Call Summary",
    trigger: "After call ends",
    icon: Mail,
    iconBg: "bg-amber-500/20",
    badge: "Webhook",
    lifecycle: "after",
    enabled: true,
    type: "webhook",
  },
]

function FunctionsPanel({ open, onClose, templateSlug }: { open: boolean; onClose: () => void; templateSlug: string }) {
  const [functions, setFunctions] = useState<AgentFunction[]>(
    templateSlug !== "blank" ? DEFAULT_FUNCTIONS : []
  )
  const [showModal, setShowModal] = useState(false)
  const [editFn, setEditFn] = useState<AgentFunction | null>(null)

  const openAdd = () => { setEditFn(null); setShowModal(true) }
  const openEdit = (fn: AgentFunction) => { setEditFn(fn); setShowModal(true) }

  const handleSave = (fn: AgentFunction) => {
    setFunctions((prev) => {
      const idx = prev.findIndex((f) => f.id === fn.id)
      if (idx >= 0) { const updated = [...prev]; updated[idx] = fn; return updated }
      return [...prev, fn]
    })
  }

  const handleToggle = (id: string) =>
    setFunctions((prev) => prev.map((f) => f.id === id ? { ...f, enabled: !f.enabled } : f))

  const handleDelete = (id: string) =>
    setFunctions((prev) => prev.filter((f) => f.id !== id))

  if (!open) return null

  const lifecycleGroups: { id: FunctionLifecycle; label: string }[] = [
    { id: "before", label: "Before Call" },
    { id: "during", label: "During Call" },
    { id: "after", label: "After Call" },
  ]

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/50" onClick={onClose} />

      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[420px] bg-popover border-l border-border/60 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center justify-between mb-0.5">
            <h2 className="text-base font-bold text-foreground">Functions</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <X size={16} />
            </button>
          </div>
          <p className="text-xs text-muted-foreground">Define what your agent can do before, during, and after each call</p>
        </div>

        {/* Flat list grouped by lifecycle */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {functions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Zap size={40} className="text-violet/30" />
              <p className="text-sm font-medium text-foreground">No functions yet</p>
              <p className="text-xs text-muted-foreground text-center max-w-[220px]">Add a function to fetch data, trigger actions, or automate tasks during your calls.</p>
              <button
                onClick={openAdd}
                className="mt-1 px-4 py-2 rounded-lg bg-violet text-white text-xs font-medium hover:opacity-90 transition-opacity"
              >
                + Add Function
              </button>
            </div>
          ) : (
            <>
              {lifecycleGroups.map(({ id, label }) => {
                const group = functions.filter((f) => f.lifecycle === id)
                if (group.length === 0) return null
                return (
                  <div key={id}>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">{label}</p>
                    <div className="space-y-2">
                      {group.map((fn) => (
                        <FunctionCard
                          key={fn.id}
                          fn={fn}
                          onToggle={() => handleToggle(fn.id)}
                          onEdit={() => openEdit(fn)}
                          onDelete={() => handleDelete(fn.id)}
                        />
                      ))}
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </div>

        {/* Footer add button */}
        {functions.length > 0 && (
          <div className="px-4 py-3 border-t border-border shrink-0">
            <button
              onClick={openAdd}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-violet/30 text-violet text-sm font-medium hover:bg-violet/10 transition-all"
            >
              <Plus size={14} /> Add Function
            </button>
          </div>
        )}
      </div>

      <FunctionFormModal
        open={showModal}
        onClose={() => setShowModal(false)}
        editFn={editFn}
        onSave={handleSave}
      />
    </>
  )
}

// Settings Modal (full-screen overlay)
// ─── Knowledge Base Panel (slide-over) ────────────���────────────────────��─────

interface AttachedKB { id: string; name: string; chunks: number; sources: number; status: "indexed" | "processing" }

const GLOBAL_KBS: AttachedKB[] = [
  { id: "kb-1", name: "Company FAQ", chunks: 312, sources: 2, status: "indexed" },
  { id: "kb-2", name: "Healthcare Protocols", chunks: 847, sources: 2, status: "indexed" },
  { id: "kb-3", name: "Product Catalog", chunks: 0, sources: 1, status: "processing" },
]

function KBAttachPicker({ onClose, onAttach, alreadyAttached }: { onClose: () => void; onAttach: (kb: AttachedKB) => void; alreadyAttached: string[] }) {
  const [query, setQuery] = useState("")
  const filtered = GLOBAL_KBS.filter((k) => !alreadyAttached.includes(k.id) && k.name.toLowerCase().includes(query.toLowerCase()))
  return (
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Attach Knowledge Base</h3>
          <button onClick={onClose} className="p-1 rounded-md text-muted-foreground hover:bg-muted transition-colors"><X size={14} /></button>
        </div>
        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <Globe size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="w-full pl-7 pr-3 py-1.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/50 transition-colors" />
          </div>
        </div>
        <div className="px-3 pb-3 space-y-1.5 max-h-64 overflow-y-auto">
          {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No knowledge bases available</p>}
          {filtered.map((kb) => (
            <div key={kb.id} className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-muted transition-colors">
              <div className="w-7 h-7 rounded-lg bg-violet/10 flex items-center justify-center shrink-0"><BookOpen size={13} className="text-violet" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{kb.name}</p>
                <p className="text-xs text-muted-foreground">{kb.chunks} chunks · {kb.sources} sources</p>
              </div>
              <button onClick={() => { onAttach(kb); onClose() }} className="px-2.5 py-1 rounded-lg bg-violet text-white text-xs font-medium hover:opacity-90 transition-opacity shrink-0">Attach</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function KnowledgeBasePanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [scrapeUrl, setScrapeUrl] = useState("")
  const [scrapeSteps, setScrapeSteps] = useState<{ label: string; status: "pending" | "loading" | "done" }[]>([])
  const [scraping, setScraping] = useState(false)
  const [attached, setAttached] = useState<AttachedKB[]>([])
  const [showPicker, setShowPicker] = useState(false)
  const [autoRetrieve, setAutoRetrieve] = useState(true)
  const [injectContext, setInjectContext] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [createMode, setCreateMode] = useState(false)
  const [kbName, setKbName] = useState("")
  const [kbContent, setKbContent] = useState("")
  const [creating, setCreating] = useState(false)
  const [createTab, setCreateTab] = useState<"file" | "text">("text")
  const [uploadedFiles, setUploadedFiles] = useState<{ name: string; progress: number }[]>([])
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  const simulateUpload = (files: FileList | null) => {
    if (!files) return
    const names = Array.from(files).map((f) => ({ name: f.name, progress: 0 }))
    setUploadedFiles(names)
    names.forEach((_, i) => {
      const steps = [20, 50, 80, 100]
      steps.forEach((p, j) => {
        setTimeout(() => {
          setUploadedFiles((prev) => prev.map((f, fi) => fi === i ? { ...f, progress: p } : f))
        }, (j + 1) * 400)
      })
    })
  }

  const handleScrape = () => {
    if (!scrapeUrl || scraping) return
    setScraping(true)
    const steps = [
      "Crawling pages...",
      "Extracting content...",
      "Knowledge base ready — attached!",
    ]
    setScrapeSteps(steps.map((label, i) => ({ label, status: (i === 0 ? "loading" : "pending") as "pending" | "loading" | "done" })))
    steps.forEach((_, i) => {
      setTimeout(() => {
        setScrapeSteps((prev) => prev.map((s, j) => ({ ...s, status: j < i ? "done" : j === i ? (i === steps.length - 1 ? "done" : "loading") : "pending" })))
        if (i === steps.length - 1) {
          setScraping(false)
          const domain = scrapeUrl.replace(/https?:\/\//, "").split("/")[0]
          const newKb: AttachedKB = { id: `kb_scraped_${Date.now()}`, name: domain, chunks: 0, sources: 1, status: "processing" }
          setAttached((prev) => [...prev, newKb])
          showToast("Knowledge base attached")
        }
      }, (i + 1) * 900)
    })
  }

  const handleDetach = (id: string) => {
    setAttached((prev) => prev.filter((k) => k.id !== id))
    showToast("Knowledge base detached")
  }

  const handleCreateKB = () => {
    if (!kbName || !kbContent || creating) return
    setCreating(true)
    const steps = [
      "Processing content...",
      "Chunking documents...",
      "Knowledge base created — attached!",
    ]
    setScrapeSteps(steps.map((label, i) => ({ label, status: (i === 0 ? "loading" : "pending") as "pending" | "loading" | "done" })))
    steps.forEach((_, i) => {
      setTimeout(() => {
        setScrapeSteps((prev) => prev.map((s, j) => ({ ...s, status: j < i ? "done" : j === i ? (i === steps.length - 1 ? "done" : "loading") : "pending" })))
        if (i === steps.length - 1) {
          setCreating(false)
          const contentLength = kbContent.split(/\s+/).length
          const chunks = Math.ceil(contentLength / 100)
          const newKb: AttachedKB = { id: `kb_created_${Date.now()}`, name: kbName, chunks, sources: 1, status: "processing" }
          setAttached((prev) => [...prev, newKb])
          setKbName("")
          setKbContent("")
          setCreateMode(false)
          showToast("Knowledge base created and attached")
        }
      }, (i + 1) * 900)
    })
  }

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[420px] bg-card border-l border-border flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-border shrink-0">
          <div className="flex items-center justify-between mb-0.5">
            <h2 className="text-base font-bold text-foreground">Knowledge Base</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"><X size={16} /></button>
          </div>
          <p className="text-xs text-muted-foreground">Attach document collections your agent references during calls</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Quick Train */}
          <div className="rounded-lg bg-violet/[0.06] border border-violet/25 p-3.5">
            <div className="flex items-center gap-2 mb-1">
              <Globe size={14} className="text-violet shrink-0" />
              <span className="text-sm font-semibold text-foreground">Train from your website</span>
            </div>
                <p className="text-xs text-muted-foreground mb-2.5 leading-relaxed">Paste a URL and we&apos;ll build and attach a knowledge base instantly</p>
            <div className="flex gap-2">
              <input
                value={scrapeUrl}
                onChange={(e) => setScrapeUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                disabled={scraping}
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors disabled:opacity-50"
              />
              <button
                onClick={handleScrape}
                disabled={scraping || !scrapeUrl}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 shrink-0 transition-opacity"
              >
                {scraping ? <Loader2 size={11} className="animate-spin" /> : null}
                {scraping ? "Scraping..." : "Scrape →"}
              </button>
            </div>
            {scrapeSteps.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {scrapeSteps.map((step, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {step.status === "done"
                      ? <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
                      : step.status === "loading"
                      ? <Loader2 size={12} className="text-violet animate-spin shrink-0" />
                      : <span className="w-3 h-3 rounded-full border-2 border-border inline-block shrink-0" />}
                    <span className={cn("text-xs", step.status === "done" ? "text-emerald-400" : step.status === "loading" ? "text-foreground" : "text-muted-foreground")}>{step.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Create KB */}
          {!createMode ? (
            <button
              onClick={() => setCreateMode(true)}
              className="w-full py-2.5 rounded-xl border border-emerald-400/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-500/10 transition-colors flex items-center justify-center gap-2"
            >
              <Plus size={13} /> Create New KB
            </button>
          ) : (
            <div className="rounded-lg bg-emerald-500/[0.06] border border-emerald-500/25 p-3.5">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-foreground">Create New Knowledge Base</span>
              </div>

              {/* Tabs */}
              <div className="flex gap-0 mb-3 border-b border-border">
                {[
                  { id: "text", label: "Text" },
                  { id: "file", label: "File" },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setCreateTab(t.id as "text" | "file"); setUploadedFiles([]) }}
                    className={cn(
                      "px-3 py-2 text-xs font-medium border-b-2 -mb-px transition-all",
                      createTab === t.id
                        ? "text-foreground border-emerald-500"
                        : "text-muted-foreground border-transparent hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* KB Name */}
              <input
                value={kbName}
                onChange={(e) => setKbName(e.target.value)}
                placeholder="Knowledge base name"
                disabled={creating}
                className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-emerald-500/50 transition-colors disabled:opacity-50 mb-2"
              />

              {/* Tab Content */}
              {createTab === "text" && (
                <textarea
                  value={kbContent}
                  onChange={(e) => setKbContent(e.target.value)}
                  placeholder="Paste your content here..."
                  disabled={creating}
                  rows={4}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-emerald-500/50 transition-colors disabled:opacity-50 resize-none mb-2"
                />
              )}

              {createTab === "file" && (
                <>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); simulateUpload(e.dataTransfer.files) }}
                    onClick={() => fileRef.current?.click()}
                    className={cn(
                      "border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all mb-2",
                      dragging
                        ? "border-emerald-500 bg-emerald-500/5"
                        : "border-border hover:border-emerald-500/40 hover:bg-muted/30"
                    )}
                  >
                    <div className="text-2xl mb-1.5 text-muted-foreground/40">↑</div>
                    <p className="text-xs font-medium text-foreground mb-0.5">Drag files here or browse</p>
                    <div className="flex items-center justify-center gap-1 flex-wrap mt-1.5">
                      {["PDF", "DOCX", "TXT", "CSV"].map((f) => (
                        <span key={f} className="text-[9px] text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded-full">{f}</span>
                      ))}
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      multiple
                      disabled={creating}
                      className="hidden"
                      onChange={(e) => simulateUpload(e.target.files)}
                    />
                  </div>
                  {uploadedFiles.length > 0 && (
                    <div className="space-y-1.5 mb-2">
                      {uploadedFiles.map((f, i) => (
                        <div key={i} className="rounded-lg bg-background border border-border p-2">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] text-foreground truncate">{f.name}</span>
                            {f.progress === 100
                              ? <CheckCircle2 size={11} className="text-emerald-400 shrink-0" />
                              : <span className="text-[10px] text-muted-foreground">{f.progress}%</span>}
                          </div>
                          <div className="w-full h-0.5 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-300",
                                f.progress === 100 ? "bg-emerald-400" : "bg-emerald-500"
                              )}
                              style={{ width: `${f.progress}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* Progress Steps */}
              {scrapeSteps.length > 0 && (
                <div className="space-y-1.5 mb-2">
                  {scrapeSteps.map((step, i) => (
                    <div key={i} className="flex items-center gap-2">
                      {step.status === "done"
                        ? <CheckCircle2 size={11} className="text-emerald-400 shrink-0" />
                        : step.status === "loading"
                        ? <Loader2 size={11} className="text-emerald-600 dark:text-emerald-400 animate-spin shrink-0" />
                        : <span className="w-2.5 h-2.5 rounded-full border-2 border-border inline-block shrink-0" />}
                      <span
                        className={cn(
                          "text-xs",
                          step.status === "done"
                            ? "text-emerald-400"
                            : step.status === "loading"
                            ? "text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={handleCreateKB}
                  disabled={
                    creating ||
                    !kbName ||
                    (createTab === "text" ? !kbContent : uploadedFiles.length === 0)
                  }
                  className="flex-1 flex items-center gap-1.5 justify-center px-3 py-1.5 rounded-lg bg-emerald-600 dark:bg-emerald-500 text-white text-xs font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {creating ? <Loader2 size={10} className="animate-spin" /> : null}
                  {creating ? "Creating..." : "Create KB →"}
                </button>
                <button
                  onClick={() => {
                    setCreateMode(false)
                    setScrapeSteps([])
                    setUploadedFiles([])
                  }}
                  disabled={creating}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-muted text-foreground text-xs font-medium hover:bg-muted/80 disabled:opacity-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Attached Knowledge Bases</p>
            {attached.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 gap-2 border border-dashed border-border rounded-xl">
                <BookOpen size={20} className="text-muted-foreground/40" />
                <p className="text-xs text-muted-foreground text-center">No knowledge bases attached<br />Train above or attach one below</p>
              </div>
            ) : (
              <div className="space-y-2">
                {attached.map((kb) => (
                  <div key={kb.id} className="flex items-center gap-3 p-3 rounded-lg bg-violet/[0.04] border border-violet/20 transition-all duration-200">
                    <div className="w-8 h-8 rounded-lg bg-violet/15 flex items-center justify-center shrink-0">
                      <BookOpen size={14} className="text-violet" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{kb.name}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-xs text-muted-foreground">{kb.chunks} chunks · {kb.sources} source{kb.sources !== 1 ? "s" : ""}</p>
                        {kb.status === "processing" && <span className="flex items-center gap-1 text-[10px] text-amber-400"><Loader2 size={9} className="animate-spin" /> Indexing</span>}
                        {kb.status === "indexed" && <span className="text-[10px] text-emerald-400">Indexed</span>}
                      </div>
                    </div>
                    <button onClick={() => handleDetach(kb.id)} className="p-1.5 rounded-md text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"><X size={13} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attach existing button */}
          <button onClick={() => setShowPicker(true)} className="w-full py-2.5 rounded-xl border border-violet/30 text-violet text-xs font-medium hover:bg-violet/10 transition-colors flex items-center justify-center gap-2">
            <Plus size={13} /> Attach Existing KB
          </button>

          {/* Retrieval settings */}
          <div className="pt-4 border-t border-border space-y-3">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Retrieval Behavior</p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-foreground">Auto-retrieve on every turn</p>
                <p className="text-xs text-muted-foreground">Searches KB before every agent response</p>
              </div>
              <Switch checked={autoRetrieve} onCheckedChange={setAutoRetrieve} />
            </div>
            {autoRetrieve && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-violet/[0.06] border border-violet/20">
                <span className="text-violet text-sm shrink-0 mt-0.5">ⓘ</span>
                <p className="text-xs text-violet/80 leading-relaxed">No prompt changes needed — Ari searches automatically</p>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-foreground">Inject as system context</p>
                <p className="text-xs text-muted-foreground">Adds KB content directly into the agent&apos;s prompt</p>
              </div>
              <Switch checked={injectContext} onCheckedChange={setInjectContext} />
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-border shrink-0">
          <button onClick={onClose} className="w-full py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity">
            Done
          </button>
        </div>
      </div>

      {showPicker && (
        <KBAttachPicker
          onClose={() => setShowPicker(false)}
          alreadyAttached={attached.map((k) => k.id)}
          onAttach={(kb) => { setAttached((prev) => [...prev, kb]); showToast("Knowledge base attached") }}
        />
      )}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[80] flex items-center gap-2 px-4 py-3 rounded-lg bg-card border border-border shadow-xl text-sm text-foreground">
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          {toast}
        </div>
      )}
    </>
  )
}

// ─── Voice Picker Dropdown ─────────────────────────────────────────────���─────

type VoiceEntry = { id: string; name: string; gender: string; age: string; type: string }

const PROVIDERS = [
  { id: "cartesia",  label: "Cartesia",       voices: CARTESIA_VOICES },
  { id: "local",     label: "Local (Piper)",   voices: LOCAL_VOICES    },
]

function VoicePickerDropdown({ open, onClose, selectedVoice, onSelectVoice }: {
  open: boolean
  onClose: () => void
  selectedVoice: typeof VOICE_OPTIONS[0]
  onSelectVoice: (voice: typeof VOICE_OPTIONS[0]) => void
}) {
  const [voiceSlot, setVoiceSlot]   = useState<"primary" | "fallback">("primary")
  const [provider,  setProvider]    = useState("cartesia")
  const [search,    setSearch]      = useState("")
  const [gender,    setGender]      = useState<"All" | "M" | "F">("All")
  const [playing,   setPlaying]     = useState<string | null>(null)

  const playVoice = (id: string) => {
    setPlaying(id)
    setTimeout(() => setPlaying(null), 2000)
  }

  const currentProvider = PROVIDERS.find((p) => p.id === provider)!
  const filtered: VoiceEntry[] = currentProvider.voices.filter(
    (v) =>
      (gender === "All" || v.gender === gender) &&
      v.name.toLowerCase().includes(search.toLowerCase())
  )

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[560px] bg-card border-l border-border flex flex-col shadow-2xl">

        {/* ── Header ── */}
        <div className="px-6 py-5 border-b border-border shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground tracking-tight">Select Voice</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Choose a voice for your agent</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* ── Primary / Fallback slot toggle ── */}
        <div className="px-6 pt-4 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-muted w-fit">
            {(["primary", "fallback"] as const).map((slot) => (
              <button
                key={slot}
                onClick={() => setVoiceSlot(slot)}
                className={cn(
                  "px-4 py-1.5 rounded-md text-xs font-semibold transition-all",
                  voiceSlot === slot
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {slot === "primary" ? "Primary Voice" : "Fallback Voice"}
              </button>
            ))}
          </div>
          {voiceSlot === "fallback" && (
            <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1.5">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-violet shrink-0" />
              Used automatically if the primary voice is unavailable during a call
            </p>
          )}
        </div>

        {/* ── Provider tabs ── */}
        <div className="px-6 pt-4 shrink-0">
          <div className="flex items-center border-b border-border gap-0">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                onClick={() => setProvider(p.id)}
                className={cn(
                  "px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px",
                  provider === p.id
                    ? "border-violet text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Filters ── */}
        <div className="px-6 py-3 shrink-0 flex items-center gap-2">
          {/* Gender filter */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-muted">
            {(["All", "M", "F"] as const).map((g) => (
              <button
                key={g}
                onClick={() => setGender(g)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all",
                  gender === g ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {g === "All" ? "All" : g === "M" ? "Male" : "Female"}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1">
            <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search voices..."
              className="w-full pl-8 pr-3 py-2 rounded-lg bg-muted border border-border text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
            />
          </div>
        </div>

        {/* ── Voice list ── */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          {/* Column header */}
          <div className="grid gap-4 px-3 py-2 mb-1 border-b border-border" style={{ gridTemplateColumns: "1fr 180px 140px" }}>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Voice</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Traits</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Voice ID</span>
          </div>

          <div className="divide-y divide-border">
            {filtered.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">No voices match your filters</p>
            ) : (
              filtered.map((voice) => {
                const isSelected = selectedVoice.id === voice.id
                return (
                  <div
                    key={voice.id}
                    onClick={() => onSelectVoice({ ...voice, accent: "", gender: voice.gender === "M" ? "Male" : "Female" })}
                    className={cn(
                      "grid gap-4 items-center px-3 py-3 cursor-pointer transition-colors rounded-lg my-0.5",
                      isSelected ? "bg-violet/8 border border-violet/20" : "hover:bg-muted/50 border border-transparent"
                    )}
                    style={{ gridTemplateColumns: "1fr 180px 140px" }}
                  >
                    {/* Name + play */}
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={(e) => { e.stopPropagation(); playVoice(voice.id) }}
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all",
                          playing === voice.id
                            ? "bg-violet text-white"
                            : "border border-border text-muted-foreground hover:border-violet/50 hover:text-violet"
                        )}
                      >
                        {playing === voice.id
                          ? <Gauge size={11} className="animate-spin" />
                          : <Play size={10} className="fill-current ml-0.5" />
                        }
                      </button>
                      <span className={cn("text-sm font-semibold truncate", isSelected ? "text-violet" : "text-foreground")}>
                        {voice.name}
                      </span>
                      {isSelected && <CheckCircle2 size={14} className="text-violet shrink-0" />}
                    </div>

                    {/* Trait tags */}
                    <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                      <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-medium text-muted-foreground border border-border shrink-0">
                        {voice.gender === "M" ? "Male" : "Female"}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-medium text-muted-foreground border border-border shrink-0">
                        {voice.age}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-medium text-muted-foreground border border-border shrink-0 whitespace-nowrap">
                        {voice.accent}
                      </span>
                    </div>

                    {/* Voice ID */}
                    <span className="text-[11px] text-muted-foreground font-mono truncate">
                      {voice.id}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="px-6 py-4 border-t border-border shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-violet/15 flex items-center justify-center shrink-0">
              <Volume2 size={12} className="text-violet" />
            </div>
            <span className="text-sm font-medium text-foreground truncate">{selectedVoice.name}</span>
            <span className="text-xs text-muted-foreground shrink-0">{voiceSlot}</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
          >
            Confirm
          </button>
        </div>
      </div>
    </>
  )
}

// ── STT Picker Slide-over ──────────────────────────────────────────────────
function STTPickerSlideOver({
  open,
  onClose,
  selectedSTT,
  onSelectSTT,
}: {
  open: boolean
  onClose: () => void
  selectedSTT: typeof STT_OPTIONS[0]
  onSelectSTT: (stt: typeof STT_OPTIONS[0]) => void
}) {
  const [search, setSearch] = useState("")
  const POPULAR_LANGUAGES = ["English", "Spanish", "French", "German", "Arabic", "Hindi"]

  const filtered = STT_OPTIONS.filter((m) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      m.name.toLowerCase().includes(q) ||
      m.provider.toLowerCase().includes(q) ||
      m.languages.some((l) => l.toLowerCase().includes(q))
    )
  })

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[520px] bg-card border-l border-border flex flex-col shadow-2xl">

        {/* Header */}
        <div className="px-6 py-5 border-b border-border shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground tracking-tight">Select STT Model</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Choose a speech-to-text model for your agent</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-6 py-3 shrink-0">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by model name or language..."
              className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-violet/50 transition-colors"
              autoFocus
            />
          </div>
          {search.trim() && (
            <p className="text-[11px] text-muted-foreground mt-1.5 px-1">
              Showing models that support{' '}
              <span className="text-foreground font-medium">{search}</span>
            </p>
          )}

          {/* Popular language quick-filter chips */}
          <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-border/30">
            {POPULAR_LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => setSearch(lang)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-medium transition-all",
                  search.toLowerCase() === lang.toLowerCase()
                    ? "bg-violet text-white"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted border border-border/50 hover:border-violet/30"
                )}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Column headers */}
        <div className="px-6 shrink-0">
          <div className="grid px-3 py-2 border-b border-border" style={{ gridTemplateColumns: "1fr 90px 80px" }}>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Model</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Latency</span>
            <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">Languages</span>
          </div>
        </div>

        {/* Model list */}
        <div className="flex-1 overflow-y-auto px-6 pb-4">
          <div className="divide-y divide-border">
            {filtered.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm text-muted-foreground">No models support that language</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Try a different language name</p>
              </div>
            ) : (
              filtered.map((model) => {
                const isSelected = selectedSTT.id === model.id
                return (
                  <div
                    key={model.id}
                    onClick={() => { onSelectSTT(model); onClose() }}
                    className={cn(
                      "grid items-center px-3 py-3.5 cursor-pointer transition-colors rounded-lg my-0.5",
                      isSelected ? "bg-violet/8 border border-violet/20" : "hover:bg-muted/50 border border-transparent"
                    )}
                    style={{ gridTemplateColumns: "1fr 90px 80px" }}
                  >
                    {/* Name + provider + badges */}
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={cn("text-sm font-semibold", isSelected ? "text-violet" : "text-foreground")}>
                          {model.name}
                        </span>
                        {isSelected && <CheckCircle2 size={13} className="text-violet shrink-0" />}
                        {model.badge && (
                          <span className="px-1.5 py-0.5 rounded-full bg-violet/10 text-violet text-[10px] font-semibold">
                            {model.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-muted-foreground">{model.provider}</span>
                    </div>

                    {/* Latency */}
                    <span className="text-xs text-muted-foreground font-mono">{model.latency}</span>

                    {/* Language count */}
                    <span className="text-xs text-muted-foreground">{model.languages.length} langs</span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border shrink-0 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-full bg-violet/15 flex items-center justify-center shrink-0">
              <Mic size={12} className="text-violet" />
            </div>
            <span className="text-sm font-medium text-foreground truncate">{selectedSTT.name}</span>
            <span className="text-xs text-muted-foreground shrink-0">{selectedSTT.provider}</span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity shrink-0"
          >
            Confirm
          </button>
        </div>
      </div>
    </>
  )
}

// ─── Speech Settings Panel ───────────────────────────────────────────────────

function SpeechSettingsPanel() {
  const [talkingSpeed, setTalkingSpeed] = useState(100)
  const [responseEagerness, setResponseEagerness] = useState(0.7)
  const [eagernessAdjust, setEagernessAdjust] = useState(false)
  const [interruptSensitivity, setInterruptSensitivity] = useState(0.7)
  const [patienceLevel, setPatienceLevel] = useState<"low" | "medium" | "high">("medium")
  const [silenceDuration, setSilenceDuration] = useState(8)
  const [maxReminders, setMaxReminders] = useState(2)
  const [backgroundSound, setBackgroundSound] = useState("none")
  const [soundVolume, setSoundVolume] = useState(30)
  const [normalization, setNormalization] = useState(true)
  const [fillerWords, setFillerWords] = useState(false)
  const [noiseCancellation, setNoiseCancellation] = useState(true)
  
  // Advanced Settings - Timezone & Scheduling
  const [timezone, setTimezone] = useState("UTC")
  const [schedule, setSchedule] = useState<{ day: string; enabled: boolean; start: string; end: string }[]>([
    { day: "Monday", enabled: true, start: "09:00", end: "17:00" },
    { day: "Tuesday", enabled: true, start: "09:00", end: "17:00" },
    { day: "Wednesday", enabled: true, start: "09:00", end: "17:00" },
    { day: "Thursday", enabled: true, start: "09:00", end: "17:00" },
    { day: "Friday", enabled: true, start: "09:00", end: "17:00" },
    { day: "Saturday", enabled: false, start: "09:00", end: "17:00" },
    { day: "Sunday", enabled: false, start: "09:00", end: "17:00" },
  ])
  
  // Advanced Settings - Call Limits
  const [maxCallDuration, setMaxCallDuration] = useState(10)
  const [hardCutoff, setHardCutoff] = useState(false)
  
  const TIMEZONES = [
    { value: "UTC", label: "UTC — Coordinated Universal Time" },
    { value: "America/New_York", label: "GMT-5 — New York" },
    { value: "America/Chicago", label: "GMT-6 — Chicago" },
    { value: "America/Los_Angeles", label: "GMT-8 — Los Angeles" },
    { value: "Europe/London", label: "GMT+0 — London" },
    { value: "Europe/Paris", label: "GMT+1 — Paris" },
    { value: "Asia/Tokyo", label: "GMT+9 — Tokyo" },
    { value: "Asia/Karachi", label: "GMT+5 — Karachi" },
    { value: "Australia/Sydney", label: "GMT+10 — Sydney" },
  ]

  return (
    <div className="rounded-lg bg-card border border-border p-6 space-y-6">
      {/* Talking Speed */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-semibold text-foreground">Talking Speed</label>
            <div className="group relative">
              <AlertCircle size={14} className="text-muted-foreground cursor-help" />
              <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                  How fast the agent speaks
                </div>
              </div>
            </div>
          </div>
          <span className="text-sm font-semibold text-violet">{talkingSpeed}%</span>
        </div>
        <input
          type="range"
          min="50"
          max="200"
          step="5"
          value={talkingSpeed}
          onChange={(e) => setTalkingSpeed(parseInt(e.target.value))}
          className="w-full h-2 rounded-lg bg-muted appearance-none cursor-pointer accent-violet"
        />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>Slow</span>
          <span>Conversational</span>
          <span>Fast</span>
        </div>
      </div>

      <div className="border-b border-border" />

      {/* Response Eagerness */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <label className="text-sm font-semibold text-foreground">Response Eagerness</label>
            <div className="group relative">
              <AlertCircle size={14} className="text-muted-foreground cursor-help" />
              <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                  How quickly the agent starts responding after the user finishes speaking
                </div>
              </div>
            </div>
          </div>
          <span className="text-sm font-semibold text-violet">{responseEagerness.toFixed(1)}</span>
        </div>
        <p className="text-xs text-muted-foreground mb-3">Higher values = faster response, but may interrupt the caller prematurely.</p>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.1"
          value={responseEagerness}
          onChange={(e) => setResponseEagerness(parseFloat(e.target.value))}
          className="w-full h-2 rounded-lg bg-muted appearance-none cursor-pointer accent-violet"
        />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground mb-3">
          <span>Patient</span>
          <span>Balanced</span>
          <span>Eager</span>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={eagernessAdjust}
            onChange={(e) => setEagernessAdjust(e.target.checked)}
            className="w-4 h-4 rounded border border-border bg-muted cursor-pointer accent-violet"
          />
          <span className="text-xs text-foreground">Dynamically adjust based on conversation pace</span>
        </label>
        {eagernessAdjust && (
          <div className="mt-2 flex items-start gap-2 p-2 rounded-lg bg-violet/[0.06] border border-violet/20">
            <span className="text-violet text-xs shrink-0 mt-0.5">ⓘ</span>
            <p className="text-xs text-violet/80">The agent will self-calibrate eagerness based on how fast the caller speaks</p>
          </div>
        )}
      </div>

      <div className="border-b border-border" />

      {/* Interruption Sensitivity */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <label className="text-sm font-semibold text-foreground">Interruption Sensitivity</label>
            <div className="group relative">
              <AlertCircle size={14} className="text-muted-foreground cursor-help" />
              <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                  How easily the caller can interrupt the agent mid-sentence
                </div>
              </div>
            </div>
          </div>
          <span className="text-sm font-semibold text-violet">{interruptSensitivity.toFixed(1)}</span>
        </div>
        <p className="text-xs text-muted-foreground mb-3">High sensitivity = agent stops immediately when caller speaks. Low = agent finishes its sentence.</p>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.1"
          value={interruptSensitivity}
          onChange={(e) => setInterruptSensitivity(parseFloat(e.target.value))}
          className="w-full h-2 rounded-lg bg-muted appearance-none cursor-pointer accent-violet"
        />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>Low</span>
          <span>Medium</span>
          <span>High</span>
        </div>
      </div>

      <div className="border-b border-border" />

      {/* Patience Level */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <label className="text-sm font-semibold text-foreground">Patience Level</label>
          <div className="group relative">
            <AlertCircle size={14} className="text-muted-foreground cursor-help" />
            <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
              <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                How long the agent waits in silence before sending a reminder
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {["low", "medium", "high"].map((level) => (
            <button
              key={level}
              onClick={() => setPatienceLevel(level as typeof patienceLevel)}
              className={cn(
                "py-2 rounded-lg text-sm font-medium transition-all border",
                patienceLevel === level
                  ? "bg-violet border-violet text-white"
                  : "bg-muted border-border text-muted-foreground hover:border-border/60"
              )}
            >
              {level.charAt(0).toUpperCase() + level.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-border" />

      {/* Reminder Message Frequency */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <label className="text-sm font-semibold text-foreground">Reminder Message Frequency</label>
          <div className="group relative">
            <AlertCircle size={14} className="text-muted-foreground cursor-help" />
            <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
              <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                How often the agent sends a prompt if the caller goes silent
              </div>
            </div>
          </div>
        </div>
                <p className="text-xs text-muted-foreground mb-3">e.g. &apos;Are you still there?&apos; &mdash; sent after a configurable silence duration.</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground whitespace-nowrap">After silence of:</label>
            <input
              type="number"
              min="1"
              max="60"
              value={silenceDuration}
              onChange={(e) => setSilenceDuration(Number(e.target.value))}
              className="flex-1 px-2 py-1.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50"
            />
            <span className="text-xs text-muted-foreground">sec</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground whitespace-nowrap">Max reminders:</label>
            <input
              type="number"
              min="1"
              max="10"
              value={maxReminders}
              onChange={(e) => setMaxReminders(Number(e.target.value))}
              className="flex-1 px-2 py-1.5 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50"
            />
          </div>
        </div>
      </div>

      <div className="border-b border-border" />

      {/* Background Sound */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <label className="text-sm font-semibold text-foreground">Background Sound</label>
          <div className="group relative">
            <AlertCircle size={14} className="text-muted-foreground cursor-help" />
            <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
              <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                Adds ambient audio to make the call feel more natural
              </div>
            </div>
          </div>
        </div>
        <select
          value={backgroundSound}
          onChange={(e) => setBackgroundSound(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors mb-3"
        >
          <option value="none">None</option>
          <option value="office">Office Ambience</option>
          <option value="callcenter">Call Center</option>
          <option value="coffee">Coffee Shop</option>
          <option value="whitenoise">White Noise</option>
        </select>
        {backgroundSound !== "none" && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs text-muted-foreground">Volume</label>
              <span className="text-xs text-violet">{soundVolume}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={soundVolume}
              onChange={(e) => setSoundVolume(parseInt(e.target.value))}
              className="w-full h-2 rounded-lg bg-muted appearance-none cursor-pointer accent-violet"
            />
          </div>
        )}
      </div>

      <div className="border-b border-border" />

      {/* Toggles */}
      <div className="space-y-3">
        {/* Speech Normalization */}
        <div className="flex items-start justify-between gap-3 py-3 border-b border-border/50">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <label className="text-sm font-semibold text-foreground cursor-pointer">Enable Speech Normalization</label>
              <div className="group relative">
                <AlertCircle size={14} className="text-muted-foreground cursor-help" />
                <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                  <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                    Converts numbers, dates, and currency into natural spoken forms
                  </div>
                </div>
              </div>
            </div>
              <p className="text-xs text-muted-foreground">e.g. &apos;$42.50&apos; &rarr; &apos;forty-two dollars and fifty cents&apos;</p>
          </div>
          <label className="flex items-center w-10 h-6 bg-violet rounded-full cursor-pointer transition-colors" style={{ background: normalization ? "rgb(139, 92, 246)" : "rgb(107, 114, 128)" }}>
            <input
              type="checkbox"
              checked={normalization}
              onChange={(e) => setNormalization(e.target.checked)}
              className="sr-only"
            />
            <div className={cn("w-5 h-5 rounded-full bg-white shadow-md transform transition-transform", normalization ? "translate-x-4.5" : "translate-x-0.5")} />
          </label>
        </div>

        {/* Filler Words */}
        <div className="flex items-start justify-between gap-3 py-3 border-b border-border/50">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <label className="text-sm font-semibold text-foreground cursor-pointer">Filler Words</label>
              <div className="group relative">
                <AlertCircle size={14} className="text-muted-foreground cursor-help" />
                <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                  <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                    Adds natural filler sounds like &apos;um&apos;, &apos;uh-huh&apos; to sound more human
                  </div>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Makes conversations sound more natural</p>
          </div>
          <label className="flex items-center w-10 h-6 bg-gray-600 rounded-full cursor-pointer transition-colors" style={{ background: fillerWords ? "rgb(139, 92, 246)" : "rgb(107, 114, 128)" }}>
            <input
              type="checkbox"
              checked={fillerWords}
              onChange={(e) => setFillerWords(e.target.checked)}
              className="sr-only"
            />
            <div className={cn("w-5 h-5 rounded-full bg-white shadow-md transform transition-transform", fillerWords ? "translate-x-4.5" : "translate-x-0.5")} />
          </label>
        </div>

        {/* Noise Cancellation */}
        <div className="flex items-start justify-between gap-3 py-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <label className="text-sm font-semibold text-foreground cursor-pointer">Ambient Noise Cancellation</label>
              <div className="group relative">
                <AlertCircle size={14} className="text-muted-foreground cursor-help" />
                <div className="absolute bottom-full left-0 mb-2 hidden group-hover:block z-10">
                  <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                    Filters out background noise from the caller&apos;s end before transcription
                  </div>
                </div>
              </div>
            </div>
              <p className="text-xs text-muted-foreground">Clears background noise on caller&apos;s end</p>
          </div>
          <label className="flex items-center w-10 h-6 bg-violet rounded-full cursor-pointer transition-colors" style={{ background: noiseCancellation ? "rgb(139, 92, 246)" : "rgb(107, 114, 128)" }}>
            <input
              type="checkbox"
              checked={noiseCancellation}
              onChange={(e) => setNoiseCancellation(e.target.checked)}
              className="sr-only"
            />
            <div className={cn("w-5 h-5 rounded-full bg-white shadow-md transform transition-transform", noiseCancellation ? "translate-x-4.5" : "translate-x-0.5")} />
          </label>
        </div>

        {/* ─── ADVANCED SETTINGS SECTION ─── */}
        <div className="border-t border-border pt-6 mt-6">
          <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wide">Call Availability & Limits</h3>

          {/* Call Availability Schedule */}
          <div className="rounded-lg bg-muted/30 border border-border p-4 mb-6">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Timezone-Based Scheduling</label>
            <p className="text-xs text-muted-foreground mb-4">Control when your agent is allowed to answer calls based on timezone.</p>

            {/* Timezone Selector */}
            <div className="mb-4">
              <label className="block text-xs font-medium text-foreground mb-2">Timezone</label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>{tz.label}</option>
                ))}
              </select>
            </div>

            {/* Weekly Schedule Grid */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-foreground mb-3">Weekly Schedule</label>
              {schedule.map((day, idx) => (
                <div key={day.day} className="flex items-center gap-2 p-2 rounded-lg bg-card border border-border/30">
                  <input
                    type="checkbox"
                    checked={day.enabled}
                    onChange={(e) => {
                      const newSchedule = [...schedule]
                      newSchedule[idx].enabled = e.target.checked
                      setSchedule(newSchedule)
                    }}
                    className="w-4 h-4 rounded border-border accent-violet cursor-pointer"
                  />
                  <span className="text-sm text-foreground w-20">{day.day}</span>
                  <input
                    type="time"
                    value={day.start}
                    onChange={(e) => {
                      const newSchedule = [...schedule]
                      newSchedule[idx].start = e.target.value
                      setSchedule(newSchedule)
                    }}
                    disabled={!day.enabled}
                    className="w-24 px-2 py-1 rounded text-xs bg-muted border border-border text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <span className="text-xs text-muted-foreground">→</span>
                  <input
                    type="time"
                    value={day.end}
                    onChange={(e) => {
                      const newSchedule = [...schedule]
                      newSchedule[idx].end = e.target.value
                      setSchedule(newSchedule)
                    }}
                    disabled={!day.enabled}
                    className="w-24 px-2 py-1 rounded text-xs bg-muted border border-border text-foreground disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Call Limits */}
          <div className="rounded-lg bg-muted/30 border border-border p-4">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3 block">Call Limits</label>
            
            {/* Max Call Duration */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-foreground">Maximum Call Duration</label>
                <span className="text-sm font-semibold text-violet">{maxCallDuration} min</span>
              </div>
              <input
                type="number"
                min="1"
                max="120"
                value={maxCallDuration}
                onChange={(e) => setMaxCallDuration(Math.max(1, Math.min(120, parseInt(e.target.value) || 1)))}
                className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
              />
              <p className="text-xs text-muted-foreground mt-2">Calls will automatically end when this limit is reached.</p>
            </div>

            {/* Hard Cutoff Toggle */}
            <label className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border/30 cursor-pointer hover:border-border transition-colors">
              <input
                type="checkbox"
                checked={hardCutoff}
                onChange={(e) => setHardCutoff(e.target.checked)}
                className="w-4 h-4 rounded border-border accent-violet cursor-pointer"
              />
              <span className="text-sm font-medium text-foreground">Enable hard cutoff</span>
              <div className="group relative ml-auto">
                <AlertCircle size={14} className="text-muted-foreground cursor-help" />
                <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-10">
                  <div className="bg-popover border border-border rounded-lg px-3 py-2 text-xs text-foreground whitespace-nowrap shadow-lg">
                    {hardCutoff ? "Call ends immediately" : "Agent wraps up gracefully"}
                  </div>
                </div>
              </div>
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Generic Rail Panel ──────────────────────────────────────────────────────

function GenericRailPanel({ open, onClose, section }: { 
  open: boolean
  onClose: () => void
  section: { id: string; label: string; icon: LucideIcon; description: string }
}) {
  if (!open || !section) return null

  const Icon = section.icon

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[520px] bg-card border-l border-border flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border shrink-0">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-violet/20 flex items-center justify-center">
                <Icon size={18} className="text-violet" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">{section.label}</h2>
                <p className="text-sm text-muted-foreground">{section.description}</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="rounded-lg bg-muted/30 border border-border p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-violet/10 flex items-center justify-center mx-auto mb-4">
              <Icon size={24} className="text-violet" />
            </div>
            <h3 className="text-sm font-semibold text-foreground mb-2">{section.label} Configuration</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Configure {section.label.toLowerCase()} settings for your agent.
            </p>
            <p className="text-xs text-muted-foreground/70">
              This feature is coming soon. Check back later for updates.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </>
  )
}

// ─── Speech Settings Slide-Over ──────────────────────────────────────────────

function SpeechSettingsSlideOver({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-[55] bg-black/50" onClick={onClose} />
      <div className="fixed right-0 top-0 bottom-0 z-[60] w-full max-w-[520px] bg-card border-l border-border flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-5 border-b border-border shrink-0">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold text-foreground">Advanced Settings</h2>
            <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
              <X size={18} />
            </button>
          </div>
          <p className="text-sm text-muted-foreground">Configure voice, scheduling, and call limits</p>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <SpeechSettingsPanel />
        </div>

        {/* Footer */}
        <div className="border-t border-border px-6 py-4 shrink-0">
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </>
  )
}

function SettingsModal({
  open,
  onClose,
  templateSlug,
}: {
  open: boolean
  onClose: () => void
  templateSlug: string
}) {
  const [expandedSections, setExpandedSections] = useState<string[]>([])
  const [showFunctions, setShowFunctions] = useState(false)
  const [showKnowledge, setShowKnowledge] = useState(false)
  const [showVoicePanel, setShowVoicePanel] = useState(false)

  const toggleSection = (id: string) => {
    if (id === "functions") { setShowFunctions(true); return }
    if (id === "knowledge") { setShowKnowledge(true); return }
    if (id === "speech") { setShowVoicePanel(true); return }
    setExpandedSections((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    )
  }

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-50 bg-muted/95 backdrop-blur-sm">
        <div className="h-full overflow-y-auto">
          {/* Modal header */}
          <div className="sticky top-0 z-10 bg-popover/95 backdrop-blur-sm border-b border-border">
            <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Agent Settings</h2>
                <p className="text-sm text-muted-foreground">Configure advanced settings for your agent</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Modal content */}
          <div className="max-w-3xl mx-auto px-6 py-8">
            <div className="space-y-3">
              {SETTINGS_SECTIONS.map((section) => {
                const Icon = section.icon
                const expanded = expandedSections.includes(section.id)
                const isFunctions = section.id === "functions"
                const isKnowledge = section.id === "knowledge"
                const isSpeech = section.id === "speech"
                const isSlideOver = isFunctions || isKnowledge || isSpeech

                return (
                  <div
                    key={section.id}
                    className={cn(
                      "rounded-xl border transition-all duration-200",
                      expanded
                        ? "bg-muted border-violet/30"
                        : "bg-muted/30 border-border hover:border-border hover:bg-muted/50"
                    )}
                  >
                    <button
                      onClick={() => toggleSection(section.id)}
                      className="w-full p-4 flex items-start gap-3 text-left"
                    >
                      <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                        expanded ? "bg-violet/20" : "bg-muted/50"
                      )}>
                        <Icon size={18} className={expanded ? "text-violet" : "text-muted-foreground"} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{section.label}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{section.description}</p>
                      </div>
                      {isSlideOver ? (
                        <span className="text-xs text-violet shrink-0 mt-1">Open →</span>
                      ) : (
                        <ChevronDown
                          size={16}
                          className={cn(
                            "text-muted-foreground shrink-0 transition-transform mt-1",
                            expanded && "rotate-180"
                          )}
                        />
                      )}
                    </button>
                    {expanded && !isSlideOver && (
                      <div className="px-4 pb-4">
                        <div className="rounded-lg bg-muted/30 border border-border p-6">
                          <p className="text-sm text-muted-foreground">
                            Configure {section.label.toLowerCase()} settings here. Coming soon.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Functions slide-over */}
      <FunctionsPanel
        open={showFunctions}
        onClose={() => setShowFunctions(false)}
        templateSlug={templateSlug}
      />

      {/* Knowledge Base slide-over */}
      <KnowledgeBasePanel
        open={showKnowledge}
        onClose={() => setShowKnowledge(false)}
      />

      {/* Speech Settings slide-over */}
      <SpeechSettingsSlideOver
        open={showVoicePanel}
        onClose={() => setShowVoicePanel(false)}
      />
    </>
  )
}

// Live call overlay

// Custom dropdown selector
function Selector({
  label,
  value,
  options,
  open,
  onToggle,
  onSelect,
  renderOption,
}: {
  label: string
  value: { id: string; name: string }
  options: { id: string; name: string;[key: string]: string }[]
  open: boolean
  onToggle: () => void
  onSelect: (option: typeof options[0]) => void
  renderOption?: (option: typeof options[0]) => React.ReactNode
}) {
  return (
    <div className="relative">
      {label && <label className="text-xs text-muted-foreground mb-1.5 block">{label}</label>}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted border border-border hover:border-violet/50 transition-colors text-left h-10"
      >
        <span className="text-sm text-foreground truncate">{value.name}</span>
        <ChevronDown size={14} className={cn("text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-xl z-20 py-1 max-h-48 overflow-y-auto">
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                onSelect(opt)
                onToggle()
              }}
              className={cn(
                "w-full px-3 py-2 text-left hover:bg-muted/50 transition-colors",
                opt.id === value.id && "bg-violet/10"
              )}
            >
              {renderOption ? renderOption(opt) : (
                <span className="text-sm text-foreground">{opt.name}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Segmented toggle option type
type WelcomeMode = "ai" | "set" | "wait"

// ─��─ Welcome Message ──────────────────────────────────────────────────────────
// State shape: direction ("agent" | "human"), messageType ("ai" | "set"),
// agentText, waitDuration, humanAIText, humanSetText.
// Legacy inboundMode/outboundMode are no longer used here.

function WelcomeMessagePanel({
  direction,
  onDirectionChange,
  messageType,
  onMessageTypeChange,
  agentText,
  onAgentTextChange,
  waitDuration,
  onWaitDurationChange,
  humanAIText,
  onHumanAITextChange,
  humanSetText,
  onHumanSetTextChange,
}: {
  direction: "agent" | "human"
  onDirectionChange: (v: "agent" | "human") => void
  messageType: "ai" | "set"
  onMessageTypeChange: (v: "ai" | "set") => void
  agentText: string
  onAgentTextChange: (v: string) => void
  waitDuration: number
  onWaitDurationChange: (v: number) => void
  humanAIText: string
  onHumanAITextChange: (v: string) => void
  humanSetText: string
  onHumanSetTextChange: (v: string) => void
}) {
  return (
    <div className="rounded-xl bg-card border border-border/60 p-3 space-y-3">

      {/* Direction toggle — pill segmented control */}
      <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-full border border-border w-fit">
        {(["agent", "human"] as const).map((d) => (
          <button
            key={d}
            onClick={() => onDirectionChange(d)}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-medium transition-all duration-150",
              direction === d
                ? "bg-card text-foreground shadow-sm border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {d === "agent" ? "Agent Speaks First" : "Human Speaks First"}
          </button>
        ))}
      </div>

      {/* ── Agent Speaks First ── */}
      {direction === "agent" && (
        <div className="space-y-2">
          {/* Sub-toggle */}
          <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg border border-border w-fit">
            {(["ai", "set"] as const).map((t) => (
              <button
                key={t}
                onClick={() => onMessageTypeChange(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150",
                  messageType === t
                    ? "bg-[#7c3aed] text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === "ai" ? "AI Generated" : "Set Message"}
              </button>
            ))}
          </div>
          <textarea
            value={agentText}
            onChange={(e) => onAgentTextChange(e.target.value)}
            rows={2}
            placeholder={
              messageType === "ai"
                ? "Give the agent a direction \u2014 e.g. \u2018Greet the caller warmly and ask how you can help.\u2019"
                : "Type the exact words the agent will say \u2014 e.g. \u2018Hi, thanks for calling. How can I help you today?\u2019"
            }
            className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-violet/50 focus:ring-1 focus:ring-violet/20 transition-all resize-none"
          />
        </div>
      )}

      {/* ── Human Speaks First ── */}
      {direction === "human" && (
        <div className="space-y-2.5">
          <p className="text-xs text-muted-foreground">The agent will wait for the caller to speak before responding.</p>

          {/* Slider */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-medium text-foreground">How long to wait before timing out</span>
              <span className="text-xs font-semibold text-[#7c3aed] tabular-nums">{waitDuration}s</span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={waitDuration}
              onChange={(e) => onWaitDurationChange(Number(e.target.value))}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-[#7c3aed] bg-muted"
            />
          </div>

          {/* Sub-toggle */}
          <div className="flex items-center gap-0.5 p-0.5 bg-muted rounded-lg border border-border w-fit">
            {(["ai", "set"] as const).map((t) => (
              <button
                key={t}
                onClick={() => onMessageTypeChange(t)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-all duration-150",
                  messageType === t
                    ? "bg-[#7c3aed] text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === "ai" ? "LLM Generated" : "Set Message"}
              </button>
            ))}
          </div>

          {/* Single textarea — switches based on messageType */}
          <textarea
            value={messageType === "ai" ? humanAIText : humanSetText}
            onChange={(e) =>
              messageType === "ai"
                ? onHumanAITextChange(e.target.value)
                : onHumanSetTextChange(e.target.value)
            }
            rows={2}
            placeholder={
              messageType === "ai"
                ? "Describe how the agent should respond to the human\u2019s opening \u2014 e.g. \u2018Acknowledge their greeting and ask how you can help.\u2019"
                : "Type the exact reply \u2014 e.g. \u2018Hi there, how can I help you today?\u2019"
            }
            className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-violet/50 focus:ring-1 focus:ring-violet/20 transition-all resize-none"
          />
        </div>
      )}
    </div>
  )
}

function AgentEditorContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams()
  const agentIdParam = params.id as string | undefined
  const templateSlug = searchParams.get("template") || "blank"

  const initialTemplate = TEMPLATES.find((t) => t.slug === templateSlug) || TEMPLATES[0]
  const [template, setTemplate] = useState<Template | null>(initialTemplate)
  const [agentName, setAgentName] = useState(initialTemplate.name)
  const [isEditingName, setIsEditingName] = useState(false)
  const [activeTab, setActiveTab] = useState<"create" | "simulation">("create")
  const [prompt, setPrompt] = useState(initialTemplate.prompt)
  const [selectedLLM, setSelectedLLM] = useState(LLM_OPTIONS[0])
  const [selectedVoice, setSelectedVoice] = useState(VOICE_OPTIONS[0])
  const [showVoicePanel, setShowVoicePanel] = useState(false)
  const [selectedLanguage, setSelectedLanguage] = useState(LANGUAGE_OPTIONS[0])
  const [selectedSTT, setSelectedSTT] = useState(STT_OPTIONS[0])
  const [showSTTPanel, setShowSTTPanel] = useState(false)
  const [showLLMDropdown, setShowLLMDropdown] = useState(false)
  const [showVoiceDropdown, setShowVoiceDropdown] = useState(false)
  const [showLanguageDropdown, setShowLanguageDropdown] = useState(false)
  const [showSTTDropdown, setShowSTTDropdown] = useState(false)
  const [showLiveCall, setShowLiveCall] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showAssignNumber, setShowAssignNumber] = useState(false)
  const [assignedNumber, setAssignedNumber] = useState<{
    flag: string
    number: string
    label: string
  } | null>(null)
  const [activeRailPanel, setActiveRailPanel] = useState<string | null>(null)
  const [welcomeExpanded, setWelcomeExpanded] = useState(true)
  const [welcomeDirection, setWelcomeDirection] = useState<"agent" | "human">("agent")
  const [welcomeMessageType, setWelcomeMessageType] = useState<"ai" | "set">("ai")
  const [welcomeAgentText, setWelcomeAgentText] = useState("")
  const [welcomeWaitDuration, setWelcomeWaitDuration] = useState(5)
  const [welcomeHumanAIText, setWelcomeHumanAIText] = useState("")
  const [welcomeHumanSetText, setWelcomeHumanSetText] = useState("")

  const isFirstMount = useRef(true)
  const isInitialLoading = useRef(false)


  // Load template
  useEffect(() => {
    isInitialLoading.current = true
    const t = TEMPLATES.find((t) => t.slug === templateSlug) || TEMPLATES[0]
    setTemplate(t)
    setAgentName(t.name)
    setPrompt(t.prompt)
    setTimeout(() => {
      isInitialLoading.current = false
      setHasUnsavedChanges(false)
    }, 100)
  }, [templateSlug])

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClick = () => {
      setShowLLMDropdown(false)
      setShowVoiceDropdown(false)
      setShowLanguageDropdown(false)
      setShowSTTDropdown(false)
    }
    if (showLLMDropdown || showVoiceDropdown || showLanguageDropdown || showSTTDropdown) {
      document.addEventListener("click", handleClick)
      return () => document.removeEventListener("click", handleClick)
    }
  }, [showLLMDropdown, showVoiceDropdown, showLanguageDropdown, showSTTDropdown])

  const [agentId, setAgentId] = useState(agentIdParam || "")

  // Defer UUID generation to the client to avoid hydration mismatch
  useEffect(() => {
    if (!agentId) {
      setAgentId(crypto.randomUUID())
    }
  }, [])


  const [isSaving, setIsSaving] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [uiState, setUiState] = useState<any>({})

  // Fetch agent if edit mode
  useEffect(() => {
    if (agentIdParam) {
      isInitialLoading.current = true
      getAgentById(agentIdParam).then(data => {
        setAgentName(data.name || "Untitled Agent")
        
        const config = data.config || {}
        if (config.identity?.system_prompt) setPrompt(config.identity.system_prompt)
        
        const llmOpt = LLM_OPTIONS.find(l => l.id === config.llm?.model)
        if (llmOpt) setSelectedLLM(llmOpt)
        
        const voiceOpt = VOICE_OPTIONS.find(v => v.id === config.tts?.voice_id)
        if (voiceOpt) setSelectedVoice(voiceOpt)
        
        const langOpt = LANGUAGE_OPTIONS.find(l => l.id === config.identity?.language)
        if (langOpt) setSelectedLanguage(langOpt)
        
        const sttOpt = STT_OPTIONS.find(s => s.id === config.stt?.model)
        if (sttOpt) setSelectedSTT(sttOpt)
        
        if (config.configuration?.templateTabData) {
          setTemplate({ ...initialTemplate, tabData: config.configuration.templateTabData })
          setUiState(config.configuration.templateTabData)
        }

        // ── C. Re-hydrate Welcome Message settings ──────────────────────────
        const welcome = config.configuration?.welcome
        if (welcome) {
          if (welcome.whoSpeaksFirst === "agent" || welcome.whoSpeaksFirst === "human") {
            setWelcomeDirection(welcome.whoSpeaksFirst)
          }
          if (welcome.messageType === "ai" || welcome.messageType === "set") {
            setWelcomeMessageType(welcome.messageType)
          }
          if (typeof welcome.agentText === "string") setWelcomeAgentText(welcome.agentText)
          if (typeof welcome.waitDuration === "number") setWelcomeWaitDuration(welcome.waitDuration)
          if (typeof welcome.humanAIText === "string") setWelcomeHumanAIText(welcome.humanAIText)
          if (typeof welcome.humanSetText === "string") setWelcomeHumanSetText(welcome.humanSetText)
        }
        
        // Use timeout to ensure all state updates are processed before enabling the dirty-watcher effect
        setTimeout(() => {
          isInitialLoading.current = false
          setHasUnsavedChanges(false)
        }, 100)
      }).catch(err => {
        toast.error("Failed to load agent")
      })
    }
  }, [agentIdParam])

  // D. Mark form dirty whenever any config setting changes (skip initial mount & initial load)
  useEffect(() => {
    if (isFirstMount.current) { isFirstMount.current = false; return }
    if (isInitialLoading.current) return
    setHasUnsavedChanges(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    agentName, prompt, selectedLLM, selectedVoice, selectedLanguage, 
    selectedSTT, uiState, welcomeDirection, welcomeMessageType, 
    welcomeAgentText, welcomeWaitDuration, welcomeHumanAIText, 
    welcomeHumanSetText, assignedNumber
  ])


  const handleSave = async () => {
    setIsSaving(true)
    try {
      const payload = {
        name: agentName,
        identity: { name: agentName, system_prompt: prompt, language: selectedLanguage.id },
        llm: { provider: selectedLLM.provider.toLowerCase(), model: selectedLLM.id },
        stt: { provider: selectedSTT.provider.toLowerCase(), model: selectedSTT.id },
        tts: { provider: CARTESIA_VOICES.some(v => v.id === selectedVoice.id) ? 'cartesia' : 'local', voice_id: selectedVoice.id },
        // ── A. Include Welcome Message in configuration ───────────────────────
        configuration: {
          templateTabData: uiState,
          welcome: {
            whoSpeaksFirst: welcomeDirection,
            messageType: welcomeMessageType,
            agentText: welcomeAgentText,
            waitDuration: welcomeWaitDuration,
            humanAIText: welcomeHumanAIText,
            humanSetText: welcomeHumanSetText,
          },
        },
      }

      if (agentIdParam) {
        await updateAgent(agentIdParam, payload)
        toast.success("Agent updated successfully!")
      } else {
        const res = await createAgent({ id: agentId, config: payload })
        toast.success("Agent created successfully!")
        router.push(`/dashboard/agents/${res.id}/edit`)
      }
      setHasUnsavedChanges(false)
    } catch (err: any) {
      toast.error(err.message || "Failed to save agent")
    } finally {
      setIsSaving(false)
    }
  }

  if (!template) return null

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Live call overlay */}
      {showLiveCall && (
        <LiveCallOverlay
          onClose={() => setShowLiveCall(false)}
          agentId={agentId}
          agentName={agentName}
          voiceName={selectedVoice.name}
        />
      )}

      {/* Settings modal */}
      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} templateSlug={templateSlug} />

      {/* Assign Number modal */}
      {showAssignNumber && (
        <AssignNumberPanel
          onClose={() => setShowAssignNumber(false)}
          onAssign={(num) => setAssignedNumber(num ?? null)}
          currentNumber={assignedNumber}
        />
      )}

      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-popover/95 backdrop-blur-sm border-b border-border">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Left: Back + Name */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/agents"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <ArrowLeft size={16} />
            </Link>

            {isEditingName ? (
              <input
                type="text"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                onBlur={() => setIsEditingName(false)}
                onKeyDown={(e) => e.key === "Enter" && setIsEditingName(false)}
                autoFocus
                className="px-2 py-1 rounded bg-muted/50 border border-violet/50 text-foreground font-semibold focus:outline-none"
              />
            ) : (
              <button
                onClick={() => setIsEditingName(true)}
                className="font-semibold text-foreground hover:text-violet transition-colors"
              >
                {agentName}
              </button>
            )}

            <span className="px-2 py-0.5 rounded bg-muted/50 text-[10px] font-medium text-muted-foreground">
              V1
            </span>
          </div>

          {/* Center: Tabs */}
          <div className="hidden md:flex items-center gap-1">
            <button
              onClick={() => setActiveTab("create")}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors border-b-2",
                activeTab === "create"
                  ? "text-foreground border-white"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
            >
              Create
            </button>
            <button
              onClick={() => setActiveTab("simulation")}
              className={cn(
                "px-4 py-2 text-sm font-medium transition-colors border-b-2",
                activeTab === "simulation"
                  ? "text-foreground border-white"
                  : "text-muted-foreground border-transparent hover:text-foreground"
              )}
            >
              Simulation
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <Settings size={16} />
            </button>
            <button className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <MoreHorizontal size={16} />
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-4 py-2 rounded-lg border border-border bg-muted text-foreground text-sm font-medium hover:bg-muted/70 transition-colors disabled:opacity-50"
            >
              Save Draft
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className={cn(
                "px-4 py-2 rounded-lg text-white text-sm font-medium transition-colors disabled:opacity-50",
                hasUnsavedChanges ? "bg-violet ring-2 ring-violet/40 hover:bg-violet-light" : "bg-violet hover:bg-violet-light"
              )}
            >
              {isSaving ? "Saving..." : hasUnsavedChanges ? "Save *" : "Publish"}
            </button>
          </div>
        </div>

        {/* Metadata row */}
        <div className="px-4 pb-3 flex items-center gap-4 text-xs text-muted-foreground">
          <span>Agent ID: {agentId || "Generating..."}</span>
          <span className="text-white/20">|</span>
          <span>LLM: {selectedLLM.name}</span>
          <span className="text-white/20">|</span>
          <span>$0.09/min</span>
          <span className="text-white/20">|</span>
          <span>~900ms latency</span>
        </div>
      </div>

      {/* Main content: Icon rail + content + small sidebar */}
      <div className="flex-1 overflow-hidden flex">
        {/* LEFT: Icon Rail (52px) */}
        <div className="hidden lg:flex w-[52px] shrink-0 flex-col bg-popover border-r border-border">
          <div className="flex-1 py-3 flex flex-col">
            {/* Main settings icons */}
            <div className="space-y-1 px-2">
              {SETTINGS_SECTIONS.slice(0, 3).map((section) => {
                const Icon = section.icon
                const isActive = activeRailPanel === section.id
                return (
                  <div key={section.id} className="relative group">
                    <button
                      onClick={() => setActiveRailPanel(isActive ? null : section.id)}
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center transition-all",
                        isActive
                          ? "bg-violet/20 text-violet"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon size={18} />
                    </button>
                    {/* Tooltip */}
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 rounded-md bg-foreground text-background text-xs font-medium whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
                      {section.label}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Divider */}
            <div className="mx-3 my-3 border-t border-border" />

            {/* Call & transcription icons */}
            <div className="space-y-1 px-2">
              {SETTINGS_SECTIONS.slice(3, 6).map((section) => {
                const Icon = section.icon
                const isActive = activeRailPanel === section.id
                return (
                  <div key={section.id} className="relative group">
                    <button
                      onClick={() => setActiveRailPanel(isActive ? null : section.id)}
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center transition-all",
                        isActive
                          ? "bg-violet/20 text-violet"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon size={18} />
                    </button>
                    {/* Tooltip */}
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 rounded-md bg-foreground text-background text-xs font-medium whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
                      {section.label}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Divider */}
            <div className="mx-3 my-3 border-t border-border" />

            {/* Security, webhooks, MCPs */}
            <div className="space-y-1 px-2">
              {SETTINGS_SECTIONS.slice(6).map((section) => {
                const Icon = section.icon
                const isActive = activeRailPanel === section.id
                return (
                  <div key={section.id} className="relative group">
                    <button
                      onClick={() => setActiveRailPanel(isActive ? null : section.id)}
                      className={cn(
                        "w-9 h-9 rounded-lg flex items-center justify-center transition-all",
                        isActive
                          ? "bg-violet/20 text-violet"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      )}
                    >
                      <Icon size={18} />
                    </button>
                    {/* Tooltip */}
                    <div className="absolute left-full top-1/2 -translate-y-1/2 ml-2 px-2 py-1 rounded-md bg-foreground text-background text-xs font-medium whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
                      {section.label}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* CENTER: Identity & Prompt (PRIMARY) */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto p-6 lg:p-8">
            {/* Section title */}
            <h2 className="text-lg font-semibold text-foreground mb-6">Identity & Prompt</h2>

            {/* Controls row: LLM, Voice, Language, STT */}
            <div className="grid grid-cols-4 gap-3 mb-8">
              {/* LLM */}
              <div className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                <label className="text-xs text-muted-foreground uppercase tracking-wide">LLM</label>
                <Selector
                  label=""
                  value={selectedLLM}
                  options={LLM_OPTIONS}
                  open={showLLMDropdown}
                  onToggle={() => setShowLLMDropdown(!showLLMDropdown)}
                  onSelect={(opt) => setSelectedLLM(opt as typeof selectedLLM)}
                  renderOption={(opt) => (
                    <div>
                      <p className="text-sm text-foreground">{opt.name}</p>
                      <p className="text-[10px] text-muted-foreground">{opt.provider}</p>
                    </div>
                  )}
                />
              </div>

              {/* Voice */}
              <div className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                <label className="text-xs text-muted-foreground uppercase tracking-wide">Voice</label>
                <div className="relative">
                  <button
                    onClick={() => setShowVoicePanel(true)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted border border-border hover:border-violet/50 transition-colors text-left h-10"
                  >
                    <span className="text-sm text-foreground truncate">{selectedVoice.name}</span>
                    <ChevronDown size={14} className="text-muted-foreground shrink-0" />
                  </button>
                </div>
              </div>

              {/* Language */}
              <div className="flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                <label className="text-xs text-muted-foreground uppercase tracking-wide">Language</label>
                <Selector
                  label=""
                  value={selectedLanguage}
                  options={LANGUAGE_OPTIONS}
                  open={showLanguageDropdown}
                  onToggle={() => setShowLanguageDropdown(!showLanguageDropdown)}
                  onSelect={(opt) => setSelectedLanguage(opt as typeof selectedLanguage)}
                />
              </div>

              {/* STT (Speech-to-Text) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground uppercase tracking-wide">STT Model</label>
                <button
                  onClick={() => setShowSTTPanel(true)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted border border-border hover:border-violet/50 transition-colors text-left h-10"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm text-foreground truncate">{selectedSTT.name}</span>
                    <span className="text-[10px] text-muted-foreground shrink-0">{selectedSTT.provider}</span>
                  </div>
                  <ChevronDown size={14} className="text-muted-foreground shrink-0" />
                </button>
              </div>
            </div>

            {/* System Prompt + Welcome Message (Tab 5) */}
            <SystemPromptEditor
              prompt={prompt}
              onPromptChange={setPrompt}
              templateTabData={template?.tabData}
              templateSlug={templateSlug}
              welcomeDirection={welcomeDirection}
              onWelcomeDirectionChange={setWelcomeDirection}
              welcomeMessageType={welcomeMessageType}
              onWelcomeMessageTypeChange={setWelcomeMessageType}
              welcomeAgentText={welcomeAgentText}
              onWelcomeAgentTextChange={setWelcomeAgentText}
              welcomeWaitDuration={welcomeWaitDuration}
              onWelcomeWaitDurationChange={setWelcomeWaitDuration}
              welcomeHumanAIText={welcomeHumanAIText}
              onWelcomeHumanAITextChange={setWelcomeHumanAIText}
              welcomeHumanSetText={welcomeHumanSetText}
              onWelcomeHumanSetTextChange={setWelcomeHumanSetText}
              onUiStateChange={setUiState}
            />

          </div>
        </div>

        {/* RIGHT: Quick Actions (compact sidebar) */}
        <div className="hidden lg:block w-72 border-l border-border bg-white/[0.01] p-4">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-4">
            Quick Actions
          </h3>
          <div className="space-y-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setShowLiveCall(true)}
                  disabled={hasUnsavedChanges || !agentIdParam}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-violet/10 border border-violet/20 hover:border-violet/40 hover:bg-violet/20 transition-all text-left group disabled:opacity-50 disabled:cursor-not-allowed disabled:saturate-50"
                >
                  <div className="w-9 h-9 rounded-lg bg-violet/20 flex items-center justify-center group-disabled:bg-muted/50 transition-colors">
                    <Play size={16} className="text-violet" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">Test Agent</p>
                    <p className="text-xs text-muted-foreground">Start a test call</p>
                  </div>
                </button>
              </TooltipTrigger>
              {(hasUnsavedChanges || !agentIdParam) && (
                <TooltipContent side="right">
                  {!agentIdParam ? "Save the agent first before testing." : "Please save your configuration before testing."}
                </TooltipContent>
              )}
            </Tooltip>

            <button
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50 border border-border hover:border-border hover:bg-white/[0.05] transition-all text-left group"
            >
              <div className="w-9 h-9 rounded-lg bg-muted/50 flex items-center justify-center group-hover:bg-violet/20 transition-colors">
                <FileText size={16} className="text-muted-foreground group-hover:text-violet transition-colors" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">View Logs</p>
                <p className="text-xs text-muted-foreground">Call history</p>
              </div>
            </button>

            <button
              onClick={() => setShowAssignNumber(!showAssignNumber)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left group",
                assignedNumber
                  ? "bg-violet/10 border-violet/20 hover:border-violet/40 hover:bg-violet/20"
                  : "bg-muted/50 border-border hover:border-border hover:bg-white/[0.05]"
              )}
            >
              <div className={cn(
                "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
                assignedNumber
                  ? "bg-violet/20"
                  : "bg-muted/50 group-hover:bg-violet/20"
              )}>
                <PhoneIcon size={16} className={cn(
                  "transition-colors",
                  assignedNumber
                    ? "text-violet"
                    : "text-muted-foreground group-hover:text-violet"
                )} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Assign Number</p>
                <p className="text-xs text-muted-foreground">
                  {assignedNumber 
                    ? `${assignedNumber.flag} ${assignedNumber.number}` 
                    : "Link a phone number to this agent"
                  }
                </p>
              </div>
            </button>
          </div>

          {/* Agent preview card */}
          <div className="mt-6 p-4 rounded-xl bg-muted/30 border border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-violet/20 flex items-center justify-center text-violet font-semibold text-sm">
                {agentName.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{agentName}</p>
                <p className="text-xs text-muted-foreground">{template.type || "Custom"}</p>
              </div>
            </div>
            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Voice</span>
                <span className="text-foreground">{selectedVoice.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Language</span>
                <span className="text-foreground">{selectedLanguage.name}</span>
              </div>
              <div className="flex justify-between">
                <span>LLM</span>
                <span className="text-foreground">{selectedLLM.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Phone</span>
                {assignedNumber ? (
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                    <span className="text-foreground text-xs">
                      {assignedNumber.flag} {assignedNumber.number}
                    </span>
                  </div>
                ) : (
                  <span className="italic">Not assigned</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Test Agent button (visible on smaller screens / mobile) */}
      <div className="lg:hidden fixed bottom-6 right-6 z-30">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setShowLiveCall(true)}
              disabled={hasUnsavedChanges || !agentIdParam}
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-violet text-white font-medium shadow-lg shadow-violet/30 hover:bg-violet-light transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:saturate-50"
            >
              <Play size={16} />
              Test Agent
            </button>
          </TooltipTrigger>
          {(hasUnsavedChanges || !agentIdParam) && (
            <TooltipContent side="top">
              {!agentIdParam ? "Save the agent first before testing." : "Please save your configuration before testing."}
            </TooltipContent>
          )}
        </Tooltip>
      </div>

      {/* Voice Picker Panel */}
      <VoicePickerDropdown
        open={showVoicePanel}
        onClose={() => setShowVoicePanel(false)}
        selectedVoice={selectedVoice}
        onSelectVoice={setSelectedVoice}
      />

      {/* STT Picker Panel */}
      <STTPickerSlideOver
        open={showSTTPanel}
        onClose={() => setShowSTTPanel(false)}
        selectedSTT={selectedSTT}
        onSelectSTT={setSelectedSTT}
      />

      {/* Rail Panel Slide-overs */}
      {/* Functions Panel */}
      <FunctionsPanel
        open={activeRailPanel === "functions"}
        onClose={() => setActiveRailPanel(null)}
      />

      {/* Knowledge Base Panel */}
      <KnowledgeBasePanel
        open={activeRailPanel === "knowledge"}
        onClose={() => setActiveRailPanel(null)}
      />

      {/* Speech Settings Panel */}
      <SpeechSettingsSlideOver
        open={activeRailPanel === "speech"}
        onClose={() => setActiveRailPanel(null)}
      />

      {/* Generic Slide-over for other sections */}
      {activeRailPanel && !["functions", "knowledge", "speech"].includes(activeRailPanel) && (
        <GenericRailPanel
          open={true}
          onClose={() => setActiveRailPanel(null)}
          section={SETTINGS_SECTIONS.find(s => s.id === activeRailPanel)!}
        />
      )}
    </div>
  )
}

// Assign Number Panel (inline accordion inside Quick Actions)
function AssignNumberPanel({ 
  onClose,
  onAssign,
  currentNumber
}: { 
  onClose: () => void
  onAssign: (number: { flag: string; number: string; label: string } | null) => void
  currentNumber: { flag: string; number: string; label: string } | null
}) {
  const [activeTab, setActiveTab] = useState<"pick" | "buy" | "unassign">("pick")
  const [searchNumber, setSearchNumber] = useState("")
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null)
  const [callDirection, setCallDirection] = useState<"inbound" | "outbound" | "both">("both")
  const [buyStep, setBuyStep] = useState(1)
  const [selectedCountry, setSelectedCountry] = useState("US")
  const [selectedType, setSelectedType] = useState<"local" | "toll-free" | "international">("local")
  const [selectedState, setSelectedState] = useState("")
  const [capabilities, setCapabilities] = useState({ voice: true, sms: true, mms: false, whatsapp: false })
  const [buySelectedNumber, setBuySelectedNumber] = useState<string | null>(null)
  const [label, setLabel] = useState("")
  const [agreedToTerms, setAgreedToTerms] = useState(false)

  const MOCK_NUMBERS = [
    { id: "1", number: "+1 (205) 557-5201", label: "Sales Main", flag: "🇺🇸", type: "Local", capabilities: ["Voice", "SMS"], price: 1.99 },
    { id: "2", number: "+1 (310) 555-0124", label: "Support Backup", flag: "🇺🇸", type: "Local", capabilities: ["Voice", "SMS"], price: 1.99 },
    { id: "3", number: "+1 (800) 555-0100", label: "Toll-Free", flag: "🇺🇸", type: "Toll-Free", capabilities: ["Voice"], price: 2.99 },
  ]

  const COUNTRIES = [
    { code: "US", name: "United States", flag: "🇺🇸" },
    { code: "UK", name: "United Kingdom", flag: "🇬🇧" },
    { code: "CA", name: "Canada", flag: "🇨🇦" },
    { code: "AU", name: "Australia", flag: "🇦🇺" },
  ]

  const US_STATES = ["Alabama", "Alaska", "Arizona", "California", "Colorado", "Florida", "Georgia", "New York", "Texas", "Washington"]

  const AVAILABLE_NUMBERS = [
    { number: "+1 (202) 555-0123", location: "Washington, DC", capabilities: ["voice", "sms", "mms"], price: 6 },
    { number: "+1 (310) 555-0124", location: "Los Angeles, CA", capabilities: ["voice", "sms"], price: 6 },
    { number: "+1 (212) 555-0125", location: "New York, NY", capabilities: ["voice"], price: 6 },
  ]

  const filteredNumbers = MOCK_NUMBERS.filter((n) =>
    n.number.includes(searchNumber) || n.label.toLowerCase().includes(searchNumber.toLowerCase())
  )

  const selectedNum = MOCK_NUMBERS.find((n) => n.id === selectedNumber)
  const getCountryFlag = (code: string) => COUNTRIES.find((c) => c.code === code)?.flag || "🌍"

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
            <h2 className="text-base font-semibold text-foreground">Assign Number</h2>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-muted transition-colors">
              <X size={18} className="text-muted-foreground" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Tabs */}
            <div className="flex gap-1.5">
              {(["pick", "buy", "unassign"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setActiveTab(tab); setBuyStep(1) }}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                    activeTab === tab
                      ? "bg-violet text-white"
                      : "bg-muted border border-border text-foreground hover:border-violet/40"
                  )}
                >
                  {tab === "pick" ? "Pick Existing" : tab === "buy" ? "Buy New" : "Unassign"}
                </button>
              ))}
            </div>

            {/* Pick Existing */}
            {activeTab === "pick" && (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">Choose from your owned phone numbers.</p>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search numbers..."
                    value={searchNumber}
                    onChange={(e) => setSearchNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/50 transition-colors"
                  />
                  {searchNumber && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto">
                      {filteredNumbers.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-muted-foreground">
                          No numbers found. <button className="text-violet hover:underline" onClick={() => setActiveTab("buy")}>Buy a number first →</button>
                        </div>
                      ) : filteredNumbers.map((num) => (
                        <button
                          key={num.id}
                          onClick={() => { setSelectedNumber(num.id); setSearchNumber("") }}
                          className="w-full text-left px-3 py-2.5 hover:bg-muted transition-colors border-b border-border last:border-0"
                        >
                          <div className="flex items-start gap-2">
                            <span>{num.flag}</span>
                            <div>
                              <div className="font-mono text-xs font-semibold text-foreground">{num.number}</div>
                              <div className="text-xs text-muted-foreground">{num.label} • {num.type}</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedNum && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted border border-violet/30">
                    <span>{selectedNum.flag}</span>
                    <div className="flex-1">
                      <div className="font-mono text-xs font-semibold text-foreground">{selectedNum.number}</div>
                      <div className="text-xs text-muted-foreground">{selectedNum.label}</div>
                    </div>
                    <button onClick={() => setSelectedNumber(null)} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-foreground mb-1.5 block">Call Direction</label>
                  <div className="flex gap-1.5">
                    {(["inbound", "outbound", "both"] as const).map((dir) => (
                      <button
                        key={dir}
                        onClick={() => setCallDirection(dir)}
                        className={cn(
                          "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                          callDirection === dir
                            ? "bg-violet text-white border-violet"
                            : "bg-muted border-border text-foreground hover:border-violet/40"
                        )}
                      >
                        {dir === "inbound" ? "Inbound" : dir === "outbound" ? "Outbound" : "Both"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Buy New */}
            {activeTab === "buy" && (
              <div className="space-y-4">
                {/* Step Indicator */}
                <div className="flex items-center gap-2">
                  {[1, 2, 3].map((s) => (
                    <div key={s} className="flex items-center">
                      <div
                        className={cn(
                          "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors",
                          buyStep === s
                            ? "bg-violet border-violet text-white"
                            : buyStep > s
                              ? "bg-green-500 border-green-500 text-white"
                              : "bg-card border-border text-muted-foreground"
                        )}
                      >
                        {buyStep > s ? <CheckCircle2 size={14} /> : s}
                      </div>
                      {s < 3 && (
                        <div className={cn("w-6 h-0.5 mx-1", buyStep > s ? "bg-green-500" : "bg-border")} />
                      )}
                    </div>
                  ))}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {buyStep === 1 && "Search"}
                    {buyStep === 2 && "Configure"}
                    {buyStep === 3 && "Confirm"}
                  </span>
                </div>

                {/* Step 1: Search */}
                {buyStep === 1 && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-medium text-foreground mb-1.5 block">Country</label>
                      <select
                        value={selectedCountry}
                        onChange={(e) => setSelectedCountry(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground mb-1.5 block">Number Type</label>
                      <div className="flex gap-1.5">
                        {(["local", "toll-free", "international"] as const).map((type) => (
                          <button
                            key={type}
                            onClick={() => setSelectedType(type)}
                            className={cn(
                              "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                              selectedType === type
                                ? "bg-violet/10 border-violet text-violet"
                                : "bg-muted border-border text-foreground hover:border-violet/40"
                            )}
                          >
                            {type === "local" ? "Local" : type === "toll-free" ? "Toll-Free" : "International"}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedCountry === "US" && selectedType === "local" && (
                      <div>
                        <label className="text-xs font-medium text-foreground mb-1.5 block">State / Region</label>
                        <select
                          value={selectedState}
                          onChange={(e) => setSelectedState(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground focus:outline-none focus:border-violet/50 transition-colors"
                        >
                          <option value="">Select state...</option>
                          {US_STATES.map((state) => (
                            <option key={state} value={state}>{state}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="text-xs font-medium text-foreground mb-1.5 block">Capabilities needed</label>
                      <div className="grid grid-cols-2 gap-2">
                        {(["voice", "sms", "mms", "whatsapp"] as const).map((cap) => (
                          <label key={cap} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={capabilities[cap]}
                              onChange={(e) => setCapabilities({ ...capabilities, [cap]: e.target.checked })}
                              className="w-3.5 h-3.5 rounded accent-violet cursor-pointer"
                            />
                            <span className="text-xs text-foreground capitalize">{cap}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Available Numbers */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-medium text-foreground">Available Numbers</label>
                        <span className="text-xs text-muted-foreground">({AVAILABLE_NUMBERS.length})</span>
                      </div>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {AVAILABLE_NUMBERS.map((num) => (
                          <div
                            key={num.number}
                            onClick={() => setBuySelectedNumber(num.number)}
                            className={cn(
                              "p-3 rounded-lg border cursor-pointer transition-colors flex items-center gap-3",
                              buySelectedNumber === num.number
                                ? "bg-violet/5 border-violet"
                                : "bg-muted border-border hover:border-violet/40"
                            )}
                          >
                            <input
                              type="radio"
                              name="buyNumber"
                              checked={buySelectedNumber === num.number}
                              onChange={() => setBuySelectedNumber(num.number)}
                              className="w-3.5 h-3.5 accent-violet cursor-pointer shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-mono text-xs font-bold text-foreground">{num.number}</div>
                              <div className="text-xs text-muted-foreground">{num.location}</div>
                            </div>
                            <div className="text-right">
                              <div className="flex gap-1 mb-0.5 justify-end">
                                {num.capabilities.map((c) => (
                                  <span key={c} className="px-1.5 py-0.5 rounded text-xs bg-card border border-border text-foreground capitalize">{c}</span>
                                ))}
                              </div>
                              <div className="text-xs font-bold text-violet">${num.price}/mo</div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button className="w-full text-center text-xs text-muted-foreground hover:text-foreground mt-2 transition-colors">
                        Refresh for different options
                      </button>
                    </div>

                    <button
                      onClick={() => setBuyStep(2)}
                      disabled={!buySelectedNumber}
                      className={cn(
                        "w-full py-2.5 rounded-lg text-sm font-medium transition-opacity",
                        buySelectedNumber
                          ? "bg-violet text-white hover:opacity-90"
                          : "bg-muted text-muted-foreground cursor-not-allowed"
                      )}
                    >
                      Continue
                    </button>
                  </div>
                )}

                {/* Step 2: Configure */}
                {buyStep === 2 && (
                  <div className="space-y-4">
                    {/* Selected Number Summary */}
                    <div className="p-3 rounded-lg bg-muted border border-border text-center">
                      <span className="text-lg mr-1.5">{getCountryFlag(selectedCountry)}</span>
                      <span className="text-lg font-bold text-foreground font-mono">{buySelectedNumber}</span>
                      <div className="flex gap-1 justify-center mt-2">
                        {Object.entries(capabilities)
                          .filter(([_, v]) => v)
                          .map(([k]) => (
                            <span key={k} className="px-2 py-0.5 rounded text-xs border border-border text-foreground bg-card capitalize">{k}</span>
                          ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground mb-1.5 block">Label</label>
                      <input
                        type="text"
                        placeholder="e.g. Sales Main, Support Backup"
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/50 transition-colors"
                      />
                      <p className="text-xs text-muted-foreground mt-1">Give this number a name so it&apos;s easy to identify.</p>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground mb-1.5 block">Call Direction</label>
                      <div className="flex gap-1.5">
                        {(["inbound", "outbound", "both"] as const).map((dir) => (
                          <button
                            key={dir}
                            onClick={() => setCallDirection(dir)}
                            className={cn(
                              "flex-1 py-2 rounded-lg text-xs font-medium border transition-colors",
                              callDirection === dir
                                ? "bg-violet text-white border-violet"
                                : "bg-muted border-border text-foreground hover:border-violet/40"
                            )}
                          >
                            {dir === "inbound" ? "Inbound" : dir === "outbound" ? "Outbound" : "Both"}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1.5">
                        {callDirection === "inbound" && "Agent answers incoming calls to this number."}
                        {callDirection === "outbound" && "Agent initiates calls using this number."}
                        {callDirection === "both" && "Agent handles both incoming and outgoing calls."}
                      </p>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <button onClick={() => setBuyStep(1)} className="flex-1 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors">
                        Back
                      </button>
                      <button onClick={() => setBuyStep(3)} className="flex-1 py-2 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity">
                        Continue
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: Confirm */}
                {buyStep === 3 && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted border border-border space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Number</span>
                        <span className="font-mono font-semibold text-foreground">{buySelectedNumber}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Label</span>
                        <span className="text-foreground">{label || "—"}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Direction</span>
                        <span className="text-foreground capitalize">{callDirection}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Capabilities</span>
                        <span className="text-foreground">
                          {Object.entries(capabilities).filter(([_, v]) => v).map(([k]) => k).join(", ") || "—"}
                        </span>
                      </div>
                      <div className="border-t border-border pt-3 flex justify-between text-sm">
                        <span className="text-muted-foreground">Monthly cost</span>
                        <span className="font-bold text-violet">{selectedType === "toll-free" ? "$4.99" : "$6.00"}/month</span>
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 cursor-pointer p-3 rounded-lg border border-border bg-card">
                      <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => setAgreedToTerms(e.target.checked)}
                        className="w-4 h-4 rounded accent-violet mt-0.5 shrink-0 cursor-pointer"
                      />
                      <span className="text-xs text-muted-foreground">
                        I confirm this number will be billed at the rate shown above and assigned to this agent immediately.
                      </span>
                    </label>

                    <div className="flex gap-2">
                      <button onClick={() => setBuyStep(2)} className="flex-1 py-2.5 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors">
                        Back
                      </button>
                      <button
                        onClick={() => {
                          onAssign({
                            flag: getCountryFlag(selectedCountry),
                            number: buySelectedNumber!,
                            label: label || "No label"
                          })
                          setBuyStep(1)
                          setBuySelectedNumber(null)
                          setLabel("")
                          setCallDirection("both")
                          setAgreedToTerms(false)
                          setActiveTab("pick")
                          onClose()
                        }}
                        disabled={!agreedToTerms}
                        className={cn(
                          "flex-1 py-2.5 rounded-lg text-sm font-medium transition-opacity",
                          agreedToTerms
                            ? "bg-violet text-white hover:opacity-90 cursor-pointer"
                            : "bg-muted text-muted-foreground cursor-not-allowed"
                        )}
                      >
                        Buy &amp; Assign
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Unassign */}
            {activeTab === "unassign" && (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Remove the currently assigned number from this agent. The number will remain in your inventory.
                </p>
                {currentNumber ? (
                  <>
                    <div className="flex items-center gap-3 p-3 rounded-lg bg-muted border border-border">
                      <span>{currentNumber.flag}</span>
                      <div>
                        <div className="font-mono text-sm font-semibold text-foreground">
                          {currentNumber.number}
                        </div>
                        <div className="text-xs text-muted-foreground">{currentNumber.label}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        onAssign(null)
                        onClose()
                      }}
                      className="w-full py-2 rounded-lg border border-destructive/40 text-destructive text-sm font-medium hover:bg-destructive/5 transition-colors"
                    >
                      Unassign Number
                    </button>
                  </>
                ) : (
                  <div className="p-4 rounded-lg bg-muted border border-border text-center">
                    <p className="text-xs text-muted-foreground">No number currently assigned to this agent.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          {activeTab === "pick" && (
            <div className="border-t border-border px-5 py-4 shrink-0">
              <button
                onClick={() => {
                  if (selectedNum) {
                    onAssign({
                      flag: selectedNum.flag,
                      number: selectedNum.number,
                      label: selectedNum.label
                    })
                  }
                  onClose()
                }}
                className="w-full py-2.5 rounded-lg bg-violet text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={!selectedNum}
              >
                Assign Number
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

// Main page export - wrapped in Suspense for loading state v2
export default function AgentEditorPage() {
  return (
    <Suspense fallback={
      <div className="h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-violet/30 border-t-violet rounded-full animate-spin" />
      </div>
    }>
      <AgentEditorContent />
    </Suspense>
  )
}
