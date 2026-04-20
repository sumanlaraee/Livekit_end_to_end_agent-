"use client"

import { useState } from "react"
import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const plans = [
  {
    name: "Starter",
    monthlyPrice: 29,
    annualPrice: 24,
    description: "Perfect for small teams and solo operators.",
    features: ["150 minutes / month", "1 AI agent", "Basic integrations", "Email support", "Call analytics dashboard", "2 languages"],
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Growth",
    monthlyPrice: 79,
    annualPrice: 66,
    description: "For growing teams that need scale and CRM sync.",
    features: ["600 minutes / month", "3 AI agents", "CRM sync (Salesforce, HubSpot, Zoho)", "Priority support", "Multilingual (70+ languages)", "Advanced analytics & exports", "Appointment scheduling", "Lead qualification engine"],
    cta: "Start Free Trial",
    popular: true,
  },
  {
    name: "Enterprise",
    monthlyPrice: null,
    annualPrice: null,
    description: "Custom infrastructure for large-scale deployments.",
    features: ["Unlimited minutes", "Unlimited AI agents", "White-label platform", "Dedicated account manager", "SLA guarantee", "Custom integrations", "On-premise deployment option", "SSO & advanced security"],
    cta: "Contact Sales",
    popular: false,
  },
]

export function Pricing() {
  const [annual, setAnnual] = useState(false)

  return (
    <section id="pricing" className="relative py-24 px-4 sm:px-6 bg-surface-2">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">Pricing</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance mb-4">Simple, Transparent Pricing</h2>
          <p className="text-muted-foreground text-lg mb-8">No hidden fees. No per-seat licensing. Pay for what you use.</p>

          <div className="inline-flex items-center gap-1 bg-card border border-border rounded-full p-1">
            <button
              onClick={() => setAnnual(false)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200",
                !annual ? "bg-violet text-white shadow-[0_0_12px_rgba(124,58,237,0.35)]" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={cn(
                "px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200",
                annual ? "bg-violet text-white shadow-[0_0_12px_rgba(124,58,237,0.35)]" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Annual
              <span className="ml-1.5 text-xs bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">–17%</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <PricingCard key={plan.name} plan={plan} annual={annual} />
          ))}
        </div>
      </div>
    </section>
  )
}

function PricingCard({ plan, annual }: { plan: (typeof plans)[0]; annual: boolean }) {
  const price = annual ? plan.annualPrice : plan.monthlyPrice

  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl p-7 transition-all duration-300",
        plan.popular
          ? "bg-card glow-border-strong"
          : "bg-card border border-border hover:border-violet/30"
      )}
    >
      {plan.popular && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
          <span className="bg-violet text-white text-xs font-bold px-4 py-1 rounded-full shadow-[0_0_16px_rgba(124,58,237,0.45)]">
            Most Popular
          </span>
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-foreground font-bold text-xl mb-1">{plan.name}</h3>
        <p className="text-muted-foreground text-sm">{plan.description}</p>
      </div>

      <div className="mb-8">
        {price !== null ? (
          <div className="flex items-end gap-1">
            <span className="text-5xl font-extrabold text-foreground">${price}</span>
            <span className="text-muted-foreground text-sm mb-2">/mo</span>
          </div>
        ) : (
          <span className="text-3xl font-extrabold text-foreground">Custom</span>
        )}
        {annual && price !== null && <p className="text-muted-foreground text-xs mt-1">Billed annually</p>}
      </div>

      <ul className="flex flex-col gap-3 mb-8 flex-1">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm text-muted-foreground">
            <Check className="w-4 h-4 text-violet shrink-0 mt-0.5" aria-hidden="true" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <Button
        className={cn(
          "w-full font-semibold",
          plan.popular
            ? "bg-violet hover:bg-violet-light text-white shadow-[0_0_16px_rgba(124,58,237,0.35)]"
            : "bg-secondary hover:bg-muted text-secondary-foreground border border-border"
        )}
      >
        {plan.cta}
      </Button>
    </div>
  )
}
