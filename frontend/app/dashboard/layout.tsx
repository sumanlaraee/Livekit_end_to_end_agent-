"use client"

// v2 - contacts route removed, phone route active
import { useState } from "react"
import { usePathname } from "next/navigation"
import { DashboardSidebar, MobileSidebar, MobileSidebarToggle } from "@/components/dashboard/sidebar"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Full-screen editor routes (no sidebar)
  const isEditorRoute = pathname?.startsWith("/dashboard/agents/new")

  if (isEditorRoute) {
    return <>{children}</>
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <DashboardSidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Mobile sidebar */}
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Mobile toggle */}
      <MobileSidebarToggle onClick={() => setMobileOpen(true)} />

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
