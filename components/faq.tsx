"use client"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = [
  { q: "What does Arcian do?", a: "Arcian is an AI voice and chat agent platform that automates inbound and outbound calls, qualifies leads, books appointments, and handles customer queries around the clock — in 70+ languages, without requiring any human agents on shift." },
  { q: "Do I need technical skills to set up Arcian?", a: "No. Arcian is built for non-technical users. Our no-code flow builder lets you configure scripts, escalation paths, and integrations through a visual interface. Most teams go live within a single business day." },
  { q: "Is Arcian available 24/7?", a: "Yes. Arcian operates continuously without downtime. Your AI agents handle customer interactions at 3am just as effectively as during business hours — including weekends and holidays." },
  { q: "What languages does Arcian support?", a: "Arcian supports 70+ languages with natural, accent-aware speech recognition and text-to-speech. This includes English, Spanish, French, German, Mandarin, Arabic, Hindi, Portuguese, and many more." },
  { q: "Which industries does Arcian support?", a: "Arcian is purpose-built for BPO, Healthcare, Telecom, eCommerce, Financial Services, Travel & Hospitality, Real Estate, and Education — with pre-tuned agent templates and compliance configurations for each vertical." },
  { q: "Is Arcian HIPAA compliant?", a: "Yes. Arcian is HIPAA compliant and SOC 2 ready. We sign Business Associate Agreements (BAAs) with healthcare customers and maintain strict data handling and audit controls required for PHI processing." },
  { q: "Can Arcian escalate to a human agent?", a: "Absolutely. You can define escalation triggers — such as specific intent, frustration signals, or complex queries — that seamlessly transfer the call to a live agent with full context and transcript handoff." },
  { q: "How does Arcian integrate with my CRM?", a: "Arcian offers native two-way sync with Salesforce, HubSpot, Zoho, and Freshdesk. Every call, qualification outcome, and appointment is automatically logged. Custom webhook and API integrations are available on Growth and Enterprise plans." },
]

export function FAQ() {
  return (
    <section id="faq" className="relative py-24 px-4 sm:px-6 bg-background">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-14">
          <p className="text-violet text-sm font-semibold uppercase tracking-widest mb-3">FAQ</p>
          <h2 className="text-4xl sm:text-5xl font-bold text-foreground text-balance">Frequently Asked Questions</h2>
        </div>
        <Accordion type="single" collapsible defaultValue="item-0">
          {faqs.map((faq, idx) => (
            <AccordionItem key={faq.q} value={`item-${idx}`} className="border-b border-border last:border-0">
              <AccordionTrigger className="text-left text-foreground hover:text-violet py-5 text-base font-medium hover:no-underline transition-colors duration-200">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm leading-relaxed pb-5">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
