import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Arcian — AI Voice & Chat Agents for Modern Businesses',
  description:
    'Arcian automates calls, qualifies leads, books appointments, and handles customer queries in 70+ languages, 24/7, without a single human on shift.',
  keywords: 'AI voice agent, chat automation, lead qualification, appointment scheduling, IVR automation',
  openGraph: {
    title: 'Arcian — AI Voice & Chat Agents',
    description: 'Automate your business calls with Arcian. 24/7, 70+ languages, sub-500ms response.',
    type: 'website',
  },
}

export const viewport: Viewport = {
  themeColor: '#7c3aed',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning data-scroll-behavior="smooth">
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
