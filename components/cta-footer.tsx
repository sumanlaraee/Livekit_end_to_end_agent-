import { Button } from "@/components/ui/button"
import Link from "next/link"

const footerLinks = {
  Product: ["Features", "Integrations", "Pricing", "Changelog", "API Docs"],
  Industries: ["BPO / Call Center", "Healthcare", "eCommerce", "Financial Services", "Real Estate"],
  Company: ["About", "Blog", "Careers", "Press", "Contact"],
  Legal: ["Privacy Policy", "Terms of Service", "HIPAA Policy", "Security", "Cookie Settings"],
}

export function CTABanner() {
  return (
    <section className="relative py-24 px-4 sm:px-6 overflow-hidden bg-violet">
      {/* subtle radial glow */}
      <div
        className="absolute inset-0 opacity-40"
        style={{ background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(255,255,255,0.15) 0%, transparent 70%)" }}
        aria-hidden="true"
      />
      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <h2 className="text-4xl sm:text-5xl font-bold text-white text-balance mb-5">
          Ready to put your calls on autopilot?
        </h2>
        <p className="text-white/80 text-lg mb-10 text-pretty">
          Join hundreds of businesses using Arcian to automate customer interactions and close more deals — 24/7.
        </p>
        <Button
          size="lg"
          className="bg-white hover:bg-gray-100 text-violet font-bold px-10 py-4 text-base shadow-[0_0_30px_rgba(255,255,255,0.25)] hover:shadow-[0_0_40px_rgba(255,255,255,0.35)] transition-all duration-300"
        >
          Start Free Trial
        </Button>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-surface-2 border-t border-border px-4 sm:px-6 pt-16 pb-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 mb-12">
          {/* Brand */}
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-violet flex items-center justify-center shadow-[0_0_12px_rgba(124,58,237,0.4)]">
                <WaveformIcon className="w-4 h-4 text-white" />
              </div>
              <span className="text-foreground font-bold text-xl">Arcian</span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              AI voice and chat agents for modern businesses.
            </p>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="text-foreground font-semibold text-sm mb-4">{category}</h4>
              <ul className="flex flex-col gap-2.5">
                {links.map((link) => (
                  <li key={link}>
                    <Link href="#" className="text-muted-foreground hover:text-foreground text-sm transition-colors duration-200">
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-border">
          <p className="text-muted-foreground text-sm">&copy; 2025 Arcian. All rights reserved.</p>
          <div className="flex items-center gap-4 text-muted-foreground text-xs">
            <span>HIPAA Compliant</span>
            <span className="opacity-40">·</span>
            <span>SOC 2 Ready</span>
            <span className="opacity-40">·</span>
            <span>256-bit TLS Encryption</span>
          </div>
        </div>
      </div>
    </footer>
  )
}

function WaveformIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1" y="5" width="2" height="6" rx="1" fill="currentColor" />
      <rect x="5" y="2" width="2" height="12" rx="1" fill="currentColor" />
      <rect x="9" y="4" width="2" height="8" rx="1" fill="currentColor" />
      <rect x="13" y="6" width="2" height="4" rx="1" fill="currentColor" />
    </svg>
  )
}
