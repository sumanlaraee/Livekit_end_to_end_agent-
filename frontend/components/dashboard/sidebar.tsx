"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import {
  BarChart2,
  Bot,
  BookOpen,
  Zap,
  GitBranch,
  FlaskConical,
  Users,
  Phone,
  Plug,
  ScrollText,
  Building2,
  Settings,
  ChevronDown,
  Sparkles,
  LogOut,
  User,
  CreditCard,
  Menu,
  X,
  Mic,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ThemeToggle } from "@/components/theme-toggle"

const primaryNav = [
  { label: "Analytics",     icon: BarChart2,    href: "/dashboard/analytics" },
  { label: "Agents",        icon: Bot,           href: "/dashboard/agents" },
  { label: "Knowledge Base",icon: BookOpen,      href: "/dashboard/knowledge-base" },
  { label: "Actions",       icon: Zap,           href: "/dashboard/actions" },
  { label: "Workflows",     icon: GitBranch,     href: "/dashboard/workflows" },
  { label: "Test Center",   icon: FlaskConical,  href: "/dashboard/test-center" },
  { label: "Phone Numbers", icon: Phone,         href: "/dashboard/phone" },
  { label: "Integrations",  icon: Plug,          href: "/dashboard/integrations" },
  { label: "Logs",          icon: ScrollText,    href: "/dashboard/logs" },
]

const secondaryNav = [
  { label: "Agency",   icon: Building2, href: "/dashboard/agency" },
  { label: "Settings", icon: Settings,  href: "/dashboard/settings" },
]

const USED_MINUTES  = 142
const TOTAL_MINUTES = 150
const USAGE_PCT     = (USED_MINUTES / TOTAL_MINUTES) * 100
const IS_CRITICAL   = USAGE_PCT > 90

function UsageRing() {
  const r     = 28
  const circ  = 2 * Math.PI * r
  const filled = (USAGE_PCT / 100) * circ
  const color  = IS_CRITICAL ? "#ef4444" : "#7c3aed"

  return (
    <div className="relative flex items-center justify-center w-20 h-20 mx-auto">
      <svg width="80" height="80" className="-rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="var(--border)"  strokeWidth="5" />
        <circle
          cx="40" cy="40" r={r} fill="none"
          stroke={color} strokeWidth="5"
          strokeDasharray={`${filled} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.4s ease" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center leading-none">
        <span className="text-xs font-bold text-foreground">142</span>
        <span className="text-[9px] text-muted-foreground">/ 150</span>
      </div>
    </div>
  )
}

function NavLink({ item, collapsed }: { item: typeof primaryNav[0]; collapsed: boolean }) {
  const pathname = usePathname()
  const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
  const Icon = item.icon

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-150 group",
        isActive
          ? "bg-primary/10 text-primary font-medium"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        collapsed && "justify-center px-2"
      )}
    >
      <Icon
        size={16}
        className={cn("shrink-0", isActive ? "text-primary" : "group-hover:text-foreground")}
      />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  )
}

export function DashboardSidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={cn(
        "flex flex-col h-full transition-all duration-200",
        "bg-sidebar-bg border-r border-sidebar-border",
        collapsed ? "w-14" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn(
        "flex items-center gap-2 px-4 py-4 border-b border-sidebar-border",
        collapsed && "justify-center px-2"
      )}>
        <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <Mic size={14} className="text-primary" />
        </div>
        {!collapsed && <span className="font-bold text-foreground tracking-tight">Arcian</span>}
        <button
          onClick={onToggle}
          className="ml-auto text-muted-foreground hover:text-foreground transition-colors hidden md:flex"
          aria-label="Toggle sidebar"
        >
          <Menu size={15} />
        </button>
      </div>

      {/* Workspace selector */}
      {!collapsed && (
        <div className="px-3 pt-3 pb-2">
          <button className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-muted border border-border hover:bg-secondary transition-colors text-left group">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0 text-xs font-bold text-white">
              A
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">My Workspace</p>
              <p className="text-[10px] text-muted-foreground">1 Member</p>
            </div>
            <ChevronDown size={12} className="text-muted-foreground shrink-0" />
          </button>
        </div>
      )}

      {/* Primary nav */}
      <nav className="flex-1 overflow-y-auto px-2 pt-2 space-y-0.5 scrollbar-none">
        {primaryNav.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} />
        ))}

        <div className="my-2 border-t border-border" />

        {secondaryNav.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* Bottom section */}
      <div className={cn("px-3 pb-4 space-y-3 border-t border-sidebar-border pt-3", collapsed && "px-2")}>
        {!collapsed && (
          <>
            {/* Usage ring */}
            <div className="rounded-xl bg-muted border border-border p-3">
              <UsageRing />
              <p className="text-center text-[11px] font-medium text-foreground mt-1">Starter Plan</p>
              <p className={cn("text-center text-[10px] mt-0.5", IS_CRITICAL ? "text-red-400" : "text-muted-foreground")}>
                {USED_MINUTES} / {TOTAL_MINUTES} MIN used
              </p>
            </div>

            {/* Earn free minutes */}
            <button className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-opacity">
              <Sparkles size={13} />
              Earn Free Minutes
            </button>
          </>
        )}

        {/* Theme toggle */}
        <div className={cn("flex items-center", collapsed ? "justify-center" : "justify-start")}>
          <ThemeToggle />
        </div>

        {/* User avatar */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              className={cn(
                "w-full flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-muted transition-colors",
                collapsed && "justify-center"
              )}
            >
              <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-xs font-semibold text-primary shrink-0">
                A
              </div>
              {!collapsed && (
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-xs font-medium text-foreground truncate">Admin User</p>
                  <p className="text-[10px] text-muted-foreground truncate">admin@arcian.ai</p>
                </div>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent side="top" align="start" className="w-44 p-1 bg-popover border border-border">
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-foreground hover:bg-muted transition-colors">
              <User size={14} className="text-muted-foreground" /> Profile
            </button>
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-foreground hover:bg-muted transition-colors">
              <CreditCard size={14} className="text-muted-foreground" /> Billing
            </button>
            <div className="my-1 border-t border-border" />
            <button className="w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-red-500 hover:bg-destructive/10 transition-colors">
              <LogOut size={14} /> Sign out
            </button>
          </PopoverContent>
        </Popover>
      </div>
    </aside>
  )
}

export function MobileSidebarToggle({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-sidebar-bg border border-sidebar-border text-foreground shadow-sm"
      aria-label="Open sidebar"
    >
      <Menu size={18} />
    </button>
  )
}

export function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onClose} />
      )}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 md:hidden transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="relative h-full">
          <DashboardSidebar collapsed={false} onToggle={onClose} />
          <button
            onClick={onClose}
            className="absolute top-4 right-3 text-muted-foreground hover:text-foreground"
            aria-label="Close sidebar"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </>
  )
}
