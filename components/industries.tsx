import type React from "react"
import { Headphones, Wifi, Stethoscope, ShoppingCart, Landmark, Plane, Home, GraduationCap } from "lucide-react"

const industries = [
  { icon: Headphones, name: "BPO / Call Center", description: "Scale to thousands of simultaneous interactions without adding headcount." },
  { icon: Wifi, name: "Telecom", description: "Automate billing queries, IVR flows, and outbound retention campaigns." },
  { icon: Stethoscope, name: "Healthcare", description: "HIPAA-compliant scheduling, reminders, and intelligent patient routing." },
  { icon: ShoppingCart, name: "eCommerce & Retail", description: "Handle order tracking, returns, and product queries on autopilot 24/7." },
  { icon: Landmark, name: "Financial Services", description: "Secure billing support, compliance checks, and payment reminder automation." },
  { icon: Plane, name: "Travel & Hospitality", description: "Booking confirmations, cancellations, rescheduling, and guest service flows." },
  { icon: Home, name: "Real Estate", description: "Property viewing scheduling, lead qualification, and follow-up automation." },
  { icon: GraduationCap, name: "Education", description: "Student onboarding, tuition reminders, and FAQ handling at scale." },
]

export function Industries() {
  return (
    <section id="industries" className="relative py-24 px-4 sm:px-6 bg-background">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">Vertical Coverage</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance">Built for Your Industry</h2>
          <p className="mt-4 text-muted-foreground text-lg max-w-xl mx-auto">
            Pre-tuned agent templates and compliance configurations for every sector.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {industries.map((industry) => (
            <IndustryCard key={industry.name} {...industry} />
          ))}
        </div>
      </div>
    </section>
  )
}

function IndustryCard({ icon: Icon, name, description }: { icon: React.ElementType; name: string; description: string }) {
  return (
    <div className="group rounded-2xl bg-card p-5 border border-border hover:border-violet/40 hover:shadow-[0_0_20px_rgba(124,58,237,0.08)] transition-all duration-300 hover:-translate-y-0.5 cursor-default">
      <div className="mb-3 w-10 h-10 rounded-lg bg-muted flex items-center justify-center group-hover:bg-violet-muted transition-colors duration-300">
        <Icon className="w-5 h-5 text-violet" aria-hidden="true" />
      </div>
      <h3 className="text-foreground font-semibold text-sm mb-1.5">{name}</h3>
      <p className="text-muted-foreground text-xs leading-relaxed">{description}</p>
    </div>
  )
}
