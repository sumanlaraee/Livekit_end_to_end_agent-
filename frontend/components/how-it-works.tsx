import { Link2, Settings2, Radio } from "lucide-react"

const steps = [
  {
    icon: Link2,
    step: "01",
    title: "Connect",
    description: "Link Arcian to your phone system, CRM, or website in minutes. No engineering required — just authenticate and go.",
  },
  {
    icon: Settings2,
    step: "02",
    title: "Customize",
    description: "Set your scripts, call flows, and escalation rules with a no-code builder. Fine-tune tone, language, and routing logic.",
  },
  {
    icon: Radio,
    step: "03",
    title: "Go Live",
    description: "Your AI agent starts handling calls and chats instantly — 24/7, in 70+ languages, with zero human intervention needed.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative py-24 px-4 sm:px-6 bg-surface-2">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">Simple Setup</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance">Up and running in minutes</h2>
          <p className="mt-4 text-muted-foreground text-lg max-w-2xl mx-auto text-pretty">
            Three steps from sign-up to fully automated customer interactions.
          </p>
        </div>

        <div className="relative flex flex-col md:flex-row items-start gap-8 md:gap-0">
          {steps.map((step, idx) => (
            <div key={step.step} className="relative flex-1 flex flex-col items-center text-center px-6">
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:block absolute top-9 left-1/2 w-full h-px"
                  style={{ background: "linear-gradient(90deg, rgba(124,58,237,0.5) 0%, rgba(124,58,237,0.08) 100%)" }}
                />
              )}
              <div className="relative z-10 mb-5 w-16 h-16 rounded-2xl bg-card border border-violet/35 flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.15)]">
                <step.icon className="w-7 h-7 text-violet" aria-hidden="true" />
              </div>
              <span className="text-xs font-bold text-violet tracking-widest uppercase mb-2">Step {step.step}</span>
              <h3 className="text-xl font-bold text-foreground mb-3">{step.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
