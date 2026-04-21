import type React from "react"
import { Phone, UserCheck, CalendarCheck, Database, Languages, BarChart3 } from "lucide-react"

const features = [
  {
    icon: Phone,
    title: "Voice & Chat Automation",
    description: "Handle inbound and outbound calls and live chats simultaneously — no queues, no hold music, no missed opportunities.",
  },
  {
    icon: UserCheck,
    title: "Lead Qualification",
    description: "Screen, score, and route leads to the right team automatically using configurable qualification criteria and scoring rules.",
  },
  {
    icon: CalendarCheck,
    title: "Appointment Scheduling",
    description: "Book, confirm, reschedule, and send reminders without any human input — fully integrated with your calendar system.",
  },
  {
    icon: Database,
    title: "CRM Integrations",
    description: "Native two-way sync with Salesforce, HubSpot, Zoho, Freshdesk, and custom CRM APIs — every interaction logged automatically.",
  },
  {
    icon: Languages,
    title: "Multilingual Support",
    description: "Communicate naturally with customers in 70+ languages globally, with accent-aware speech recognition and natural TTS.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Analytics",
    description: "Track KPIs, SLA compliance, call resolution rates, and conversion metrics live on a unified dashboard.",
  },
]

export function Features() {
  return (
    <section id="features" className="relative py-24 px-4 sm:px-6 bg-background">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">Platform Capabilities</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance">
            Everything you need to automate customer conversations
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feature) => (
            <FeatureCard key={feature.title} {...feature} />
          ))}
        </div>
      </div>
    </section>
  )
}

function FeatureCard({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description: string }) {
  return (
    <div className="group relative rounded-2xl bg-card border border-border p-6 hover:border-violet/30 hover:shadow-[0_0_20px_rgba(124,58,237,0.08)] transition-all duration-300 hover:-translate-y-0.5">
      <div className="mb-4 w-11 h-11 rounded-xl bg-violet-muted border border-violet/20 flex items-center justify-center group-hover:bg-accent transition-colors duration-300">
        <Icon className="w-5 h-5 text-violet" aria-hidden="true" />
      </div>
      <h3 className="text-foreground font-semibold text-lg mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm leading-relaxed">{description}</p>
    </div>
  )
}
