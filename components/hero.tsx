"use client"

import { Shield, Award, Globe, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"

const badges = [
  { icon: Shield, label: "HIPAA Compliant" },
  { icon: Award, label: "SOC 2 Ready" },
  { icon: Globe, label: "70+ Languages" },
  { icon: Zap, label: "Sub-500ms Response" },
]

export function Hero() {
  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 pt-24 pb-16 overflow-hidden bg-background">
      {/* Background orbs — visible in dark, subtle in light */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="orb-float absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-violet blur-[120px] opacity-[0.12] dark:opacity-[0.18]" />
        <div className="orb-float-delay absolute top-1/2 right-1/4 w-80 h-80 rounded-full bg-violet-light blur-[140px] opacity-[0.08] dark:opacity-[0.12]" />
        <div className="orb-float-slow absolute bottom-1/4 left-1/2 w-64 h-64 rounded-full bg-violet blur-[100px] opacity-[0.08] dark:opacity-[0.10]" />
        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
          style={{
            backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
          }}
        />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto">
        {/* Eyebrow */}
        <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full border border-violet/30 bg-violet-muted text-accent-foreground text-sm font-medium">
          <span className="w-2 h-2 rounded-full bg-violet animate-pulse" />
          Powered by next-gen voice AI
        </div>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-foreground leading-[1.1] tracking-tight text-balance mb-6">
          Your AI Voice Agent.{" "}
          <span className="text-violet text-glow">Always On.</span>{" "}
          Always Closing.
        </h1>

        {/* Subheadline */}
        <p className="text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed text-pretty mb-10">
          Arcian automates calls, qualifies leads, books appointments, and handles customer queries — in 70+ languages, 24/7, without a single human on shift.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
          <Button
            size="lg"
            className="bg-violet hover:bg-violet-light text-white px-8 py-3 text-base font-semibold shadow-[0_0_24px_rgba(124,58,237,0.4)] hover:shadow-[0_0_32px_rgba(124,58,237,0.6)] transition-all duration-300 w-full sm:w-auto"
          >
            Start Free Trial
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-violet/40 text-violet hover:bg-violet-muted hover:border-violet bg-transparent px-8 py-3 text-base font-semibold transition-all duration-300 w-full sm:w-auto"
            onClick={() => document.getElementById("demo")?.scrollIntoView({ behavior: "smooth" })}
          >
            Talk to Ari Live ↓
          </Button>
        </div>

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          {badges.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-3 border border-border text-muted-foreground text-xs font-medium"
            >
              <Icon className="w-3.5 h-3.5 text-violet" aria-hidden="true" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
