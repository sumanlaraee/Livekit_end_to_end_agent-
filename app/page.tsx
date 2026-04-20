import { Navbar } from "@/components/navbar"
import { Hero } from "@/components/hero"
import { SocialProof } from "@/components/social-proof"
import { HowItWorks } from "@/components/how-it-works"
import { Features } from "@/components/features"
import { Industries } from "@/components/industries"
import { DemoWidget } from "@/components/demo-widget"
import { Comparison } from "@/components/comparison"
import { Pricing } from "@/components/pricing"
import { FAQ } from "@/components/faq"
import { CTABanner, Footer } from "@/components/cta-footer"

export default function Home() {
  return (
    <main className="bg-background text-foreground overflow-x-hidden">
      <Navbar />
      <Hero />
      <SocialProof />
      <HowItWorks />
      <Features />
      <Industries />
      <DemoWidget />
      <Comparison />
      <Pricing />
      <FAQ />
      <CTABanner />
      <Footer />
    </main>
  )
}
