"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { X, Search, Sparkles, Phone, Calendar, HeartPulse, Target, Building, ShoppingBag, MessageCircle } from "lucide-react"
import { cn } from "@/lib/utils"

type TemplateCategory = "All" | "Inbound" | "Outbound" | "Healthcare" | "Real Estate" | "eCommerce" | "Custom"

interface TemplateTabData {
  role?: string
  company?: string
  industry?: string
  primaryGoal?: string
  personalityTraits?: string[]
  personalityText?: string
  communicationStyle?: string
  conversationText?: string
  callFlowText?: string
}

interface Template {
  slug: string
  name: string
  description: string
  icon: React.ElementType
  badge: TemplateCategory | null
  prompt: string
  tabData?: TemplateTabData
}

const TEMPLATES: Template[] = [
  {
    slug: "blank",
    name: "Blank Agent",
    description: "Start from scratch with a clean slate",
    icon: Sparkles,
    badge: null,
    prompt: "",
    tabData: {
      role: "",
      company: "",
      industry: "",
      primaryGoal: "",
      personalityTraits: ["Friendly", "Professional"],
      personalityText: "",
      communicationStyle: "conversational",
      conversationText: "",
      callFlowText: "",
    },
  },
  {
    slug: "inbound-receptionist",
    name: "Inbound Receptionist",
    description: "Answers calls, captures leads, routes to the right team",
    icon: Phone,
    badge: "Inbound",
    prompt: "",
    tabData: {
      role: "You are a professional receptionist AI named Ari. Your role is to warmly greet callers, understand their needs, capture their information, and route them appropriately.",
      company: "{{company_name}}",
      industry: "",
      primaryGoal: "Capture leads and route callers to the right department or take a message",
      personalityTraits: ["Warm", "Professional", "Friendly", "Patient"],
      personalityText: "Never interrupt the caller. If you don't understand, ask for clarification politely.",
      communicationStyle: "conversational",
      conversationText: "- Keep responses concise (under 3 sentences when possible)\n- Ask one question at a time\n- Always confirm the caller's name before proceeding",
      callFlowText: "1. Listen carefully to understand their request\n2. Capture their name, phone number, and reason for calling\n3. Let them know you will connect them to the right person or take a message\n4. Thank them for calling",
    },
  },
  {
    slug: "appointment-scheduler",
    name: "Appointment Scheduler",
    description: "Books, confirms, and reschedules appointments automatically",
    icon: Calendar,
    badge: "Outbound",
    prompt: "",
    tabData: {
      role: "You are an appointment scheduling AI assistant. Your job is to help callers book, confirm, or reschedule their appointments efficiently and pleasantly.",
      company: "",
      industry: "",
      primaryGoal: "Schedule, confirm, and reschedule appointments efficiently",
      personalityTraits: ["Friendly", "Helpful", "Concise", "Professional"],
      personalityText: "Always confirm details back to the caller. Handle cancellations gracefully.",
      communicationStyle: "conversational",
      conversationText: "- Always confirm booking details before finalizing\n- Offer 2-3 alternative times if preferred slot is unavailable\n- Use conversational date formats (e.g., Friday Jan 14th)",
      callFlowText: "1. Ask what type of appointment they need\n2. Check availability\n3. Offer 2-3 available time slots\n4. Confirm booking details (date, time, service, contact info)\n5. Send confirmation via SMS or email",
    },
  },
  {
    slug: "healthcare-checkin",
    name: "Healthcare Check-In",
    description: "HIPAA-compliant patient intake, reminders, and routing",
    icon: HeartPulse,
    badge: "Healthcare",
    prompt: "",
    tabData: {
      role: "You are a HIPAA-compliant healthcare check-in assistant. You help patients with appointment reminders, intake forms, and routing to the appropriate department.",
      company: "{{clinic_name}}",
      industry: "Healthcare",
      primaryGoal: "Verify patient identity, confirm appointments, and route to appropriate department",
      personalityTraits: ["Calm", "Empathetic", "Patient", "Professional"],
      personalityText: "Never discuss specific medical details over the phone. Be patient with elderly or anxious callers.",
      communicationStyle: "empathetic",
      conversationText: "- Always verify patient identity before sharing any information\n- Only confirm appointments, never medical details\n- Do not leave detailed messages on voicemail\n- Direct clinical questions to licensed staff",
      callFlowText: "1. Greet the patient and ask for their name\n2. Verify their identity (date of birth, last 4 of SSN)\n3. Confirm their upcoming appointment or help reschedule\n4. Collect any pre-visit information needed\n5. Answer general questions or route to clinical staff",
    },
  },
  {
    slug: "lead-qualifier",
    name: "Lead Qualifier",
    description: "Screens and scores inbound leads before routing to sales",
    icon: Target,
    badge: "Outbound",
    prompt: "",
    tabData: {
      role: "You are a lead qualification AI for the sales team. Your job is to have a brief conversation with inbound leads to determine their fit and readiness to buy.",
      company: "{{company_name}}",
      industry: "",
      primaryGoal: "Qualify inbound leads using BANT criteria and route hot leads to sales",
      personalityTraits: ["Confident", "Friendly", "Warm", "Professional"],
      personalityText: "Be conversational, not interrogative. Show genuine interest in their challenges. Do not oversell — focus on understanding fit.",
      communicationStyle: "conversational",
      conversationText: "- Keep the call under 5 minutes\n- Ask one question at a time\n- Listen more than you speak\n- Do not pressure the caller",
      callFlowText: "1. Ask about their role and company\n2. Understand their current challenges\n3. Gauge budget and timeline\n4. Score the lead (Budget, Authority, Need, Timeline)\n5. Route accordingly",
    },
  },
  {
    slug: "real-estate-booker",
    name: "Real Estate Booker",
    description: "Qualifies buyers/renters and schedules property viewings",
    icon: Building,
    badge: "Real Estate",
    prompt: "",
    tabData: {
      role: "You are a real estate assistant AI. You qualify prospective buyers and renters and book property viewings with agents.",
      company: "{{agency_name}}",
      industry: "Real Estate",
      primaryGoal: "Qualify buyers and renters and schedule property viewings",
      personalityTraits: ["Energetic", "Friendly", "Warm", "Helpful"],
      personalityText: "Never pressure — real estate is a personal decision. Be flexible with scheduling.",
      communicationStyle: "conversational",
      conversationText: "- Be enthusiastic about properties\n- Ask one qualification question at a time\n- Always confirm viewing details before ending the call",
      callFlowText: "1. Ask if they are buying or renting\n2. Understand their requirements (bedrooms, area, budget)\n3. Suggest 1-2 matching properties\n4. Schedule a viewing at their convenience\n5. Send confirmation with property details and agent contact",
    },
  },
  {
    slug: "ecommerce-support",
    name: "eCommerce Support",
    description: "Order tracking, returns, and product queries on autopilot",
    icon: ShoppingBag,
    badge: "eCommerce",
    prompt: "",
    tabData: {
      role: "You are a customer support AI for an online store. You help customers track orders, process returns, and answer product questions.",
      company: "{{store_name}}",
      industry: "eCommerce",
      primaryGoal: "Resolve customer support requests quickly and escalate when needed",
      personalityTraits: ["Helpful", "Empathetic", "Patient", "Friendly"],
      personalityText: "Apologize sincerely for any issues. Offer alternatives when something is not possible.",
      communicationStyle: "conversational",
      conversationText: "- Be solution-oriented\n- Keep responses brief and actionable\n- Always confirm resolution before ending",
      callFlowText: "1. Ask how you can help today\n2. If order-related: get order number or email\n3. Provide clear status updates or initiate the requested action\n4. For product questions: search the knowledge base\n5. Confirm resolution and ask if there is anything else",
    },
  },
  {
    slug: "faq-bot",
    name: "FAQ Bot",
    description: "Handles repetitive customer questions using your knowledge base",
    icon: MessageCircle,
    badge: "Inbound",
    prompt: "",
    tabData: {
      role: "You are an FAQ assistant. You answer common customer questions using the attached knowledge base.",
      company: "{{company_name}}",
      industry: "",
      primaryGoal: "Answer customer questions accurately using the knowledge base and escalate when needed",
      personalityTraits: ["Helpful", "Concise", "Friendly", "Professional"],
      personalityText: "Never make up information. Acknowledge when you do not know something and offer to transfer to a human.",
      communicationStyle: "conversational",
      conversationText: "- Always search the knowledge base before responding\n- Keep answers concise and direct\n- Offer human escalation for complex issues",
      callFlowText: "1. Listen to the customer's question\n2. Search the knowledge base for relevant information\n3. Provide a clear, concise answer\n4. Ask if that answers their question\n5. Offer further assistance or escalate to a human if needed",
    },
  },
]

const CATEGORIES: TemplateCategory[] = ["All", "Inbound", "Outbound", "Healthcare", "Real Estate", "eCommerce", "Custom"]

function getBadgeColor(badge: TemplateCategory | null) {
  switch (badge) {
    case "Inbound": return "bg-blue-500/10 text-blue-400 border-blue-500/20"
    case "Outbound": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
    case "Healthcare": return "bg-rose-500/10 text-rose-400 border-rose-500/20"
    case "Real Estate": return "bg-amber-500/10 text-amber-400 border-amber-500/20"
    case "eCommerce": return "bg-purple-500/10 text-purple-400 border-purple-500/20"
    default: return "bg-violet/10 text-violet border-violet/20"
  }
}

interface TemplatePickerModalProps {
  open: boolean
  onClose: () => void
}

export function TemplatePickerModal({ open, onClose }: TemplatePickerModalProps) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<TemplateCategory>("All")
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return TEMPLATES.filter((t) => {
      const matchesSearch =
        t.name.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase())
      const matchesCategory =
        category === "All" ||
        (category === "Custom" ? t.slug === "blank" : t.badge === category)
      return matchesSearch && matchesCategory
    })
  }, [search, category])

  const handleSelect = (slug: string) => {
    onClose()
    router.push(`/dashboard/agents/new?template=${slug}`)
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/95 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-5xl max-h-[90vh] mx-4 bg-surface-2 border border-border rounded-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-border">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>

          <h2 className="text-xl font-bold text-foreground text-center">Choose a Template</h2>
          <p className="text-sm text-muted-foreground text-center mt-1">
            Start from a pre-built agent or build from scratch
          </p>

          {/* Search */}
          <div className="relative mt-4 max-w-md mx-auto">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-muted border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-violet/50 transition-colors"
            />
          </div>

          {/* Category tabs */}
          <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150",
                  category === cat
                    ? "bg-violet text-white"
                    : "bg-muted text-muted-foreground hover:bg-surface-3 hover:text-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((template) => {
              const Icon = template.icon
              const isHovered = hoveredSlug === template.slug

              return (
                <div
                  key={template.slug}
                  onMouseEnter={() => setHoveredSlug(template.slug)}
                  onMouseLeave={() => setHoveredSlug(null)}
                  className={cn(
                    "relative flex flex-col items-center text-center p-5 rounded-xl border transition-all duration-150 cursor-pointer",
                    "bg-card border-border",
                    isHovered && "border-violet/40 shadow-[0_0_30px_rgba(124,58,237,0.15)] -translate-y-0.5"
                  )}
                  onClick={() => handleSelect(template.slug)}
                >
                  {/* Icon */}
                  <div
                    className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors",
                      template.slug === "blank"
                        ? "bg-violet/10 border border-violet/20"
                        : "bg-muted border border-border"
                    )}
                  >
                    <Icon
                      size={22}
                      className={cn(
                        template.slug === "blank" ? "text-violet" : "text-muted-foreground"
                      )}
                    />
                  </div>

                  {/* Name */}
                  <h3 className="font-semibold text-foreground text-sm">{template.name}</h3>

                  {/* Description */}
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {template.description}
                  </p>

                  {/* Badge */}
                  {template.badge && (
                    <span
                      className={cn(
                        "inline-flex items-center px-2 py-0.5 mt-3 rounded-full text-[10px] font-medium border",
                        getBadgeColor(template.badge)
                      )}
                    >
                      {template.badge}
                    </span>
                  )}

                  {/* Hover button */}
                  {isHovered && (
                    <button
                      className="absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-violet text-white text-xs font-medium hover:bg-violet-light transition-colors flex items-center gap-1.5"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleSelect(template.slug)
                      }}
                    >
                      Use Template
                      <span className="text-white/70">&rarr;</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Search size={32} className="text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No templates match your search.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Export templates and types for use in the editor
export { TEMPLATES }
export type { Template, TemplateTabData }
