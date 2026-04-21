"use client"

import { useState } from "react"
import { ChevronDown, TrendingUp, TrendingDown, Download, Calendar, HelpCircle, Zap, Brain, BookOpen, Workflow, Users, DollarSign, Edit2 } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ReferenceLine,
  FunnelChart,
  Funnel,
  LabelList,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"

// ============================================================================
// DATA & TYPES
// ============================================================================

type DateRange = "today" | "7days" | "30days" | "custom"
type Agent = "all" | "ari" | "max" | "zoe"

interface StatCardProps {
  label: string
  value: string | number
  subtitle?: string
  delta?: { value: number; isPositive: boolean }
  children?: React.ReactNode
}

// Per-agent data for filtering
const AGENT_DATA = {
  all: {
    totalCalls: 254,
    avgDuration: "3m 42s",
    successRate: 87,
    transferRate: 14,
    fcr: 73,
    minutesUsed: 142,
    minutesLimit: 150,
    callsInbound: 168,
    callsOutbound: 86,
    sentiment: { positive: 61, neutral: 28, negative: 11 },
    templateConvos: 67,
    scratchConvos: 33,
    topIntents: [
      { intent: "Schedule appointment", count: 89, percentage: 35 },
      { intent: "Check order status", count: 64, percentage: 25 },
      { intent: "Product inquiry", count: 51, percentage: 20 },
      { intent: "Billing question", count: 31, percentage: 12 },
      { intent: "Technical support", count: 19, percentage: 8 },
    ],
    kbQueries: 312,
    kbHitRate: 84,
    kbAvgConfidence: 0.87,
    kbTopQueries: [
      { query: "Return policy", hits: 48, source: "FAQ" },
      { query: "Shipping times", hits: 41, source: "Docs" },
      { query: "Product specs", hits: 38, source: "PDF" },
      { query: "Contact info", hits: 29, source: "FAQ" },
    ],
    kbMisses: [
      { query: "Custom integrations", timestamp: "2h ago" },
      { query: "Enterprise pricing", timestamp: "4h ago" },
      { query: "API rate limits", timestamp: "6h ago" },
    ],
    actionsTriggered: 187,
    actionSuccessRate: 94,
    avgActionLatency: "1.2s",
    actionBreakdown: [
      { action: "send_email", count: 52, success: 98 },
      { action: "create_ticket", count: 41, success: 95 },
      { action: "lookup_order", count: 38, success: 92 },
      { action: "schedule_meeting", count: 31, success: 90 },
      { action: "update_crm", count: 25, success: 96 },
    ],
    workflowsRun: 89,
    workflowSuccessRate: 91,
    avgStepsCompleted: 4.2,
    workflowSteps: [
      { step: "Start", count: 89 },
      { step: "Identify", count: 86 },
      { step: "Qualify", count: 78 },
      { step: "Action", count: 72 },
      { step: "Complete", count: 68 },
    ],
    recentWorkflows: [
      { name: "Lead Qualification", status: "success", steps: "5/5", duration: "2m 14s" },
      { name: "Support Ticket", status: "success", steps: "4/4", duration: "1m 52s" },
      { name: "Appointment Booking", status: "failed", steps: "3/5", duration: "1m 08s" },
      { name: "Order Lookup", status: "success", steps: "3/3", duration: "0m 45s" },
    ],
  },
  ari: {
    totalCalls: 124,
    avgDuration: "4m 12s",
    successRate: 91,
    transferRate: 9,
    fcr: 78,
    minutesUsed: 68,
    minutesLimit: 150,
    callsInbound: 124,
    callsOutbound: 0,
    sentiment: { positive: 68, neutral: 24, negative: 8 },
    templateConvos: 72,
    scratchConvos: 28,
    topIntents: [
      { intent: "General inquiry", count: 52, percentage: 42 },
      { intent: "Transfer to dept", count: 31, percentage: 25 },
      { intent: "Leave message", count: 24, percentage: 19 },
      { intent: "Business hours", count: 17, percentage: 14 },
    ],
    kbQueries: 156,
    kbHitRate: 88,
    kbAvgConfidence: 0.91,
    kbTopQueries: [
      { query: "Office hours", hits: 32, source: "FAQ" },
      { query: "Department contacts", hits: 28, source: "Docs" },
      { query: "Company location", hits: 21, source: "FAQ" },
    ],
    kbMisses: [
      { query: "Executive availability", timestamp: "3h ago" },
    ],
    actionsTriggered: 89,
    actionSuccessRate: 96,
    avgActionLatency: "0.9s",
    actionBreakdown: [
      { action: "transfer_call", count: 31, success: 97 },
      { action: "send_voicemail", count: 24, success: 100 },
      { action: "create_ticket", count: 19, success: 95 },
      { action: "send_email", count: 15, success: 93 },
    ],
    workflowsRun: 42,
    workflowSuccessRate: 95,
    avgStepsCompleted: 3.8,
    workflowSteps: [
      { step: "Start", count: 42 },
      { step: "Greet", count: 42 },
      { step: "Route", count: 40 },
      { step: "Complete", count: 38 },
    ],
    recentWorkflows: [
      { name: "Call Routing", status: "success", steps: "4/4", duration: "1m 22s" },
      { name: "Message Taking", status: "success", steps: "3/3", duration: "2m 05s" },
    ],
  },
  max: {
    totalCalls: 87,
    avgDuration: "3m 05s",
    successRate: 84,
    transferRate: 18,
    fcr: 69,
    minutesUsed: 48,
    minutesLimit: 150,
    callsInbound: 12,
    callsOutbound: 75,
    sentiment: { positive: 54, neutral: 32, negative: 14 },
    templateConvos: 58,
    scratchConvos: 42,
    topIntents: [
      { intent: "Product demo", count: 38, percentage: 44 },
      { intent: "Pricing inquiry", count: 26, percentage: 30 },
      { intent: "Schedule call", count: 15, percentage: 17 },
      { intent: "Competitor compare", count: 8, percentage: 9 },
    ],
    kbQueries: 98,
    kbHitRate: 79,
    kbAvgConfidence: 0.82,
    kbTopQueries: [
      { query: "Pricing tiers", hits: 26, source: "Docs" },
      { query: "Feature comparison", hits: 22, source: "PDF" },
      { query: "Case studies", hits: 18, source: "Docs" },
    ],
    kbMisses: [
      { query: "Enterprise pricing", timestamp: "4h ago" },
      { query: "Custom integrations", timestamp: "5h ago" },
    ],
    actionsTriggered: 62,
    actionSuccessRate: 91,
    avgActionLatency: "1.4s",
    actionBreakdown: [
      { action: "schedule_meeting", count: 26, success: 88 },
      { action: "update_crm", count: 21, success: 95 },
      { action: "send_email", count: 15, success: 93 },
    ],
    workflowsRun: 31,
    workflowSuccessRate: 84,
    avgStepsCompleted: 4.5,
    workflowSteps: [
      { step: "Start", count: 31 },
      { step: "Identify", count: 30 },
      { step: "Qualify", count: 26 },
      { step: "Pitch", count: 22 },
      { step: "Close", count: 18 },
    ],
    recentWorkflows: [
      { name: "Lead Qualification", status: "success", steps: "5/5", duration: "3m 12s" },
      { name: "Lead Qualification", status: "failed", steps: "3/5", duration: "1m 45s" },
    ],
  },
  zoe: {
    totalCalls: 43,
    avgDuration: "3m 58s",
    successRate: 81,
    transferRate: 12,
    fcr: 71,
    minutesUsed: 26,
    minutesLimit: 150,
    callsInbound: 32,
    callsOutbound: 11,
    sentiment: { positive: 58, neutral: 30, negative: 12 },
    templateConvos: 74,
    scratchConvos: 26,
    topIntents: [
      { intent: "Book appointment", count: 28, percentage: 65 },
      { intent: "Reschedule", count: 9, percentage: 21 },
      { intent: "Cancel", count: 4, percentage: 9 },
      { intent: "Availability check", count: 2, percentage: 5 },
    ],
    kbQueries: 58,
    kbHitRate: 86,
    kbAvgConfidence: 0.89,
    kbTopQueries: [
      { query: "Available slots", hits: 28, source: "API" },
      { query: "Service duration", hits: 16, source: "FAQ" },
      { query: "Cancellation policy", hits: 8, source: "Docs" },
    ],
    kbMisses: [
      { query: "Group booking", timestamp: "1d ago" },
    ],
    actionsTriggered: 36,
    actionSuccessRate: 94,
    avgActionLatency: "1.1s",
    actionBreakdown: [
      { action: "schedule_meeting", count: 28, success: 96 },
      { action: "send_confirmation", count: 24, success: 100 },
      { action: "update_calendar", count: 22, success: 91 },
    ],
    workflowsRun: 16,
    workflowSuccessRate: 94,
    avgStepsCompleted: 4.0,
    workflowSteps: [
      { step: "Start", count: 16 },
      { step: "Collect Info", count: 16 },
      { step: "Check Avail", count: 15 },
      { step: "Book", count: 14 },
      { step: "Confirm", count: 14 },
    ],
    recentWorkflows: [
      { name: "Appointment Booking", status: "success", steps: "5/5", duration: "2m 30s" },
      { name: "Reschedule", status: "success", steps: "4/4", duration: "1m 45s" },
    ],
  },
}

// Chart data - varies by agent
const getCallVolumeData = (agent: Agent) => {
  if (agent === "all") {
    return [
      { date: "Apr 1", inbound: 34, outbound: 18 },
      { date: "Apr 2", inbound: 42, outbound: 24 },
      { date: "Apr 3", inbound: 28, outbound: 15 },
      { date: "Apr 4", inbound: 51, outbound: 32 },
      { date: "Apr 5", inbound: 45, outbound: 28 },
      { date: "Apr 6", inbound: 38, outbound: 21 },
      { date: "Apr 7", inbound: 33, outbound: 19 },
      { date: "Apr 8", inbound: 29, outbound: 17 },
      { date: "Apr 9", inbound: 47, outbound: 30 },
      { date: "Apr 10", inbound: 53, outbound: 35 },
      { date: "Apr 11", inbound: 39, outbound: 22 },
      { date: "Apr 12", inbound: 26, outbound: 14 },
      { date: "Apr 13", inbound: 18, outbound: 12 },
      { date: "Apr 14", inbound: 12, outbound: 8 },
    ]
  }
  if (agent === "ari") {
    return [
      { date: "Apr 1", inbound: 18, outbound: 0 },
      { date: "Apr 2", inbound: 22, outbound: 0 },
      { date: "Apr 3", inbound: 14, outbound: 0 },
      { date: "Apr 4", inbound: 26, outbound: 0 },
      { date: "Apr 5", inbound: 24, outbound: 0 },
      { date: "Apr 6", inbound: 19, outbound: 0 },
      { date: "Apr 7", inbound: 16, outbound: 0 },
      { date: "Apr 8", inbound: 15, outbound: 0 },
      { date: "Apr 9", inbound: 24, outbound: 0 },
      { date: "Apr 10", inbound: 28, outbound: 0 },
      { date: "Apr 11", inbound: 20, outbound: 0 },
      { date: "Apr 12", inbound: 13, outbound: 0 },
      { date: "Apr 13", inbound: 9, outbound: 0 },
      { date: "Apr 14", inbound: 6, outbound: 0 },
    ]
  }
  if (agent === "max") {
    return [
      { date: "Apr 1", inbound: 2, outbound: 12 },
      { date: "Apr 2", inbound: 3, outbound: 16 },
      { date: "Apr 3", inbound: 1, outbound: 10 },
      { date: "Apr 4", inbound: 4, outbound: 21 },
      { date: "Apr 5", inbound: 2, outbound: 18 },
      { date: "Apr 6", inbound: 2, outbound: 14 },
      { date: "Apr 7", inbound: 1, outbound: 12 },
      { date: "Apr 8", inbound: 1, outbound: 11 },
      { date: "Apr 9", inbound: 3, outbound: 19 },
      { date: "Apr 10", inbound: 4, outbound: 23 },
      { date: "Apr 11", inbound: 2, outbound: 15 },
      { date: "Apr 12", inbound: 1, outbound: 9 },
      { date: "Apr 13", inbound: 1, outbound: 8 },
      { date: "Apr 14", inbound: 0, outbound: 5 },
    ]
  }
  // zoe
  return [
    { date: "Apr 1", inbound: 6, outbound: 2 },
    { date: "Apr 2", inbound: 8, outbound: 3 },
    { date: "Apr 3", inbound: 5, outbound: 1 },
    { date: "Apr 4", inbound: 9, outbound: 4 },
    { date: "Apr 5", inbound: 8, outbound: 3 },
    { date: "Apr 6", inbound: 7, outbound: 2 },
    { date: "Apr 7", inbound: 6, outbound: 2 },
    { date: "Apr 8", inbound: 5, outbound: 1 },
    { date: "Apr 9", inbound: 9, outbound: 3 },
    { date: "Apr 10", inbound: 10, outbound: 4 },
    { date: "Apr 11", inbound: 7, outbound: 2 },
    { date: "Apr 12", inbound: 5, outbound: 1 },
    { date: "Apr 13", inbound: 3, outbound: 1 },
    { date: "Apr 14", inbound: 2, outbound: 1 },
  ]
}

const getAgentTrendData = (agent: Agent) => {
  const trendBase = [
    { day: "Mon", successRate: 88, fcr: 75 },
    { day: "Tue", successRate: 89, fcr: 76 },
    { day: "Wed", successRate: 87, fcr: 74 },
    { day: "Thu", successRate: 91, fcr: 78 },
    { day: "Fri", successRate: 92, fcr: 79 },
    { day: "Sat", successRate: 90, fcr: 77 },
    { day: "Sun", successRate: 91, fcr: 78 },
  ]
  
  if (agent === "ari") {
    return [
      { day: "Mon", successRate: 90, fcr: 76 },
      { day: "Tue", successRate: 91, fcr: 77 },
      { day: "Wed", successRate: 89, fcr: 75 },
      { day: "Thu", successRate: 92, fcr: 79 },
      { day: "Fri", successRate: 93, fcr: 80 },
      { day: "Sat", successRate: 91, fcr: 78 },
      { day: "Sun", successRate: 91, fcr: 78 },
    ]
  }
  if (agent === "max") {
    return [
      { day: "Mon", successRate: 82, fcr: 68 },
      { day: "Tue", successRate: 83, fcr: 69 },
      { day: "Wed", successRate: 85, fcr: 70 },
      { day: "Thu", successRate: 84, fcr: 69 },
      { day: "Fri", successRate: 85, fcr: 70 },
      { day: "Sat", successRate: 84, fcr: 69 },
      { day: "Sun", successRate: 84, fcr: 69 },
    ]
  }
  // zoe
  return [
    { day: "Mon", successRate: 79, fcr: 69 },
    { day: "Tue", successRate: 80, fcr: 70 },
    { day: "Wed", successRate: 81, fcr: 71 },
    { day: "Thu", successRate: 82, fcr: 72 },
    { day: "Fri", successRate: 82, fcr: 72 },
    { day: "Sat", successRate: 81, fcr: 71 },
    { day: "Sun", successRate: 81, fcr: 71 },
  ]
}

const getAgentFunnelData = (agent: Agent) => {
  if (agent === "ari") {
    return [
      { name: "Greeted", value: 124 },
      { name: "Intent Detected", value: 121 },
      { name: "KB Queried", value: 119 },
      { name: "Action Triggered", value: 98 },
      { name: "Resolved", value: 97 },
    ]
  }
  if (agent === "max") {
    return [
      { name: "Greeted", value: 87 },
      { name: "Intent Detected", value: 84 },
      { name: "KB Queried", value: 81 },
      { name: "Action Triggered", value: 73 },
      { name: "Resolved", value: 73 },
    ]
  }
  // zoe
  return [
    { name: "Greeted", value: 43 },
    { name: "Intent Detected", value: 42 },
    { name: "KB Queried", value: 41 },
    { name: "Action Triggered", value: 35 },
    { name: "Resolved", value: 35 },
  ]
}

const peakHoursData = [
  ["Mon", [0, 0, 0, 0, 1, 3, 8, 15, 42, 58, 64, 71, 45, 39, 52, 61, 48, 38, 22, 15, 8, 4, 1, 0]],
  ["Tue", [0, 0, 0, 0, 2, 4, 10, 18, 48, 63, 69, 75, 52, 44, 58, 67, 54, 42, 25, 18, 10, 5, 2, 0]],
  ["Wed", [0, 0, 0, 0, 1, 3, 9, 16, 45, 60, 66, 72, 48, 42, 55, 64, 51, 40, 23, 16, 9, 4, 1, 0]],
  ["Thu", [0, 0, 0, 0, 2, 4, 11, 17, 50, 62, 68, 74, 50, 46, 59, 66, 52, 44, 26, 19, 11, 5, 2, 0]],
  ["Fri", [0, 0, 0, 0, 1, 3, 8, 14, 42, 56, 62, 69, 44, 38, 51, 60, 46, 36, 20, 14, 7, 3, 1, 0]],
  ["Sat", [0, 0, 0, 0, 0, 1, 2, 4, 8, 12, 15, 18, 14, 10, 12, 14, 10, 8, 4, 2, 1, 0, 0, 0]],
  ["Sun", [0, 0, 0, 0, 0, 0, 1, 3, 6, 10, 12, 15, 11, 9, 11, 12, 9, 6, 3, 1, 0, 0, 0, 0]],
]

const agentPerformanceData = [
  { name: "Ari", type: "Receptionist", typeTag: "Inbound", status: "Active", calls: 124, duration: "4m 12s", successRate: 91, transferRate: 9, fcr: 78, lastActive: "2 hours ago", color: "#7c3aed", initial: "A" },
  { name: "Max", type: "Lead Qualifier", typeTag: "Outbound", status: "Active", calls: 87, duration: "3m 05s", successRate: 84, transferRate: 18, fcr: 69, lastActive: "5 hours ago", color: "#0ea5e9", initial: "M" },
  { name: "Zoe", type: "Appointment Setter", typeTag: "Outbound", status: "Inactive", calls: 43, duration: "3m 58s", successRate: 81, transferRate: 12, fcr: 71, lastActive: "2 days ago", color: "#10b981", initial: "Z" },
]

// Agent comparison data (always shows all 3)
const agentComparisonData = [
  { metric: "Calls", ari: 124, max: 87, zoe: 43 },
  { metric: "Success", ari: 91, max: 84, zoe: 81 },
  { metric: "FCR", ari: 78, max: 69, zoe: 71 },
  { metric: "KB Hit", ari: 88, max: 79, zoe: 86 },
  { metric: "Action", ari: 96, max: 91, zoe: 94 },
]

const radarData = [
  { metric: "Success Rate", ari: 91, max: 84, zoe: 81, fullMark: 100 },
  { metric: "FCR", ari: 78, max: 69, zoe: 71, fullMark: 100 },
  { metric: "KB Accuracy", ari: 88, max: 79, zoe: 86, fullMark: 100 },
  { metric: "Action Success", ari: 96, max: 91, zoe: 94, fullMark: 100 },
  { metric: "Workflow", ari: 95, max: 84, zoe: 94, fullMark: 100 },
]

// Cost data (always global)
const costData = [
  { day: "Apr 1", aiCost: 12.4, humanCost: 85 },
  { day: "Apr 5", aiCost: 14.2, humanCost: 85 },
  { day: "Apr 10", aiCost: 15.8, humanCost: 85 },
  { day: "Apr 14", aiCost: 18.2, humanCost: 85 },
]

// Daily usage values (mins) — Days 1–20 are actuals, Days 21–30 are blank (future)
const dailyMins = [6.2, 6.8, 7.1, 7.5, 7.3, 7.0, 7.2, 6.9, 7.4, 7.6, 7.1, 7.3, 7.5, 7.2, 7.4, 7.7, 7.0, 7.2, 7.5, 7.8]

// Per-agent daily splits (approximate distribution)
// Ari: ~48% of usage, Max: ~34%, Zoe: ~18%
const ariDaily = dailyMins.map(d => parseFloat((d * 0.48).toFixed(2)))
const maxDaily = dailyMins.map(d => parseFloat((d * 0.34).toFixed(2)))
const zoeDaily = dailyMins.map(d => parseFloat((d * 0.18).toFixed(2)))

// Build cumulative data for days 1–30 with per-agent stacking
// "ari", "max", "zoe" = cumulative per agent (days 1-20 only)
// "ariProj", "maxProj", "zoeProj" = dashed lines (days 21-30)
const ariCumulativeTotal = ariDaily.reduce((sum, v) => sum + v, 0)
const maxCumulativeTotal = maxDaily.reduce((sum, v) => sum + v, 0)
const zoeCumulativeTotal = zoeDaily.reduce((sum, v) => sum + v, 0)
const totalCumulative = ariCumulativeTotal + maxCumulativeTotal + zoeCumulativeTotal
const projectedEnd = 149
const remainingDays = 10
const ariProjSlope = (68 - ariCumulativeTotal) / remainingDays // Ari targets 68m
const maxProjSlope = (48 - maxCumulativeTotal) / remainingDays // Max targets 48m
const zoeProjSlope = (26 - zoeCumulativeTotal) / remainingDays // Zoe targets 26m

const minuteUsageData = Array.from({ length: 30 }, (_, i) => {
  const day = i + 1
  const isActual = day <= 20
  const ari = isActual
    ? parseFloat(ariDaily.slice(0, day).reduce((s, v) => s + v, 0).toFixed(1))
    : null
  const max = isActual
    ? parseFloat(maxDaily.slice(0, day).reduce((s, v) => s + v, 0).toFixed(1))
    : null
  const zoe = isActual
    ? parseFloat(zoeDaily.slice(0, day).reduce((s, v) => s + v, 0).toFixed(1))
    : null
  const ariProj =
    day === 20
      ? ariCumulativeTotal
      : day > 20
        ? parseFloat((ariCumulativeTotal + ariProjSlope * (day - 20)).toFixed(1))
        : null
  const maxProj =
    day === 20
      ? maxCumulativeTotal
      : day > 20
        ? parseFloat((maxCumulativeTotal + maxProjSlope * (day - 20)).toFixed(1))
        : null
  const zoeProj =
    day === 20
      ? zoeCumulativeTotal
      : day > 20
        ? parseFloat((zoeCumulativeTotal + zoeProjSlope * (day - 20)).toFixed(1))
        : null
  return { day: `D${day}`, ari, max, zoe, ariProj, maxProj, zoeProj }
})

// ============================================================================
// COMPONENTS
// ============================================================================

function StatCard({ label, value, subtitle, delta, children }: StatCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        {delta && (
          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold",
            delta.isPositive
              ? "bg-green-500/10 text-green-500"
              : "bg-red-500/10 text-red-500"
          )}>
            {delta.isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {delta.isPositive ? "+" : ""}{delta.value}%
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      {children}
    </div>
  )
}

function MiniStatCard({ label, value, icon: Icon }: { label: string; value: string | number; icon?: React.ComponentType<{ size?: number; className?: string }> }) {
  return (
    <div className="bg-muted/50 rounded-lg p-3 space-y-1">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon size={12} className="text-muted-foreground" />}
        <p className="text-[11px] text-muted-foreground">{label}</p>
      </div>
      <p className="text-lg font-bold text-foreground">{value}</p>
    </div>
  )
}

function PeakHoursHeatmap() {
  const hours = Array.from({ length: 24 }, (_, i) => {
    const h = i % 12 || 12
    const period = i < 12 ? "a" : "p"
    return i % 3 === 0 ? `${h}${period}` : null
  })

  const getColorIntensity = (value: number) => {
    if (value === 0) return "bg-violet/5"
    if (value < 15) return "bg-violet/20"
    if (value < 30) return "bg-violet/40"
    if (value < 45) return "bg-violet/60"
    if (value < 60) return "bg-violet/80"
    return "bg-violet"
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div className="flex gap-1">
            <div className="w-12 flex-shrink-0" />
            {hours.map((h, i) => (
              <div key={i} className="w-8 h-6 flex items-center justify-center text-[10px] text-muted-foreground flex-shrink-0">
                {h}
              </div>
            ))}
          </div>
          {peakHoursData.map(([day, dayHours]) => (
            <div key={day} className="flex gap-1">
              <div className="w-12 flex items-center text-xs font-medium text-muted-foreground flex-shrink-0">
                {day}
              </div>
              {(dayHours as number[]).map((value, i) => (
                <div
                  key={i}
                  className={cn("w-8 h-8 rounded-md flex-shrink-0 transition-colors", getColorIntensity(value))}
                  title={`${value} calls`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 justify-center pt-2 border-t border-border">
        <span className="text-xs text-muted-foreground">Low</span>
        <div className="flex gap-1">
          {[0.1, 0.2, 0.4, 0.6, 0.8, 1].map((intensity) => (
            <div key={intensity} className="w-4 h-4 rounded" style={{ backgroundColor: `rgba(124, 58, 237, ${intensity})` }} />
          ))}
        </div>
        <span className="text-xs text-muted-foreground">High</span>
      </div>
    </div>
  )
}

function AgentPerformanceTable({ selectedAgent, onSelectAgent }: { selectedAgent: Agent; onSelectAgent: (agent: Agent) => void }) {
  const [selectedRow, setSelectedRow] = useState<string | null>(null)

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-2 text-left font-semibold text-foreground">Agent</th>
              <th className="px-4 py-2 text-left font-semibold text-foreground">Status</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Total Calls</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Avg Duration</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Success Rate</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Transfer Rate</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">FCR %</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Sentiment</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">KB Hit %</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Minutes Consumed</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Actions</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground">Last Active</th>
              <th className="px-4 py-2 text-right font-semibold text-foreground"></th>
            </tr>
          </thead>
          <tbody>
            {agentPerformanceData.map((agent) => {
              const isHighlighted = selectedAgent !== "all" && agent.name.toLowerCase() === selectedAgent
              const agentData = AGENT_DATA[agent.name.toLowerCase() as Agent]
              const sentimentScore = (agentData.sentiment.positive * 1 + agentData.sentiment.neutral * 0.5) / (agentData.sentiment.positive + agentData.sentiment.neutral + agentData.sentiment.negative)
              
              return (
                <tr
                  key={agent.name}
                  onClick={() => setSelectedRow(selectedRow === agent.name ? null : agent.name)}
                  className={cn(
                    "border-b border-border cursor-pointer transition-colors",
                    isHighlighted ? "bg-violet/10 border-violet/20" : selectedRow === agent.name ? "bg-violet/5" : "hover:bg-muted/50"
                  )}
                >
                  <td className="px-4 py-3 flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      style={{ background: `${agent.color}33`, border: `1px solid ${agent.color}40` }}
                    >
                      <span style={{ color: agent.color }}>{agent.initial}</span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{agent.name}</p>
                      <p className="text-xs text-muted-foreground">{agent.type}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      "inline-flex px-2 py-1 rounded-full text-xs font-medium",
                      agent.status === "Active"
                        ? "bg-green-500/10 text-green-500 border border-green-500/20"
                        : "bg-muted text-muted-foreground border border-border"
                    )}>
                      {agent.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-foreground">{agent.calls}</td>
                  <td className="px-4 py-3 text-right text-foreground">{agent.duration}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center gap-2 justify-end">
                      <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-violet" style={{ width: `${agent.successRate}%` }} />
                      </div>
                      <span className="text-foreground font-medium">{agent.successRate}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-foreground">{agent.transferRate}%</td>
                  <td className="px-4 py-3 text-right text-foreground">{agent.fcr}%</td>
                  <td className="px-4 py-3 text-right text-foreground">{sentimentScore.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right text-foreground">{agentData.kbHitRate}%</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-foreground font-semibold">{agentData.minutesUsed}m</span>
                      <div className="w-24 h-1.5 rounded-full bg-muted overflow-hidden">
                        <div 
                          className="h-full bg-violet" 
                          style={{ width: `${(agentData.minutesUsed / 150) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">{((agentData.minutesUsed / 150) * 100).toFixed(0)}% of plan</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-foreground">{agentData.actionsTriggered}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground text-xs">{agent.lastActive}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectAgent(agent.name.toLowerCase() as Agent)
                      }}
                      className="px-2 py-1 text-xs font-medium rounded bg-violet/10 text-violet hover:bg-violet/20 transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ============================================================================
// PAGE
// ============================================================================

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>("30days")
  const [agent, setAgent] = useState<Agent>("all")
  const [costPerMinute, setCostPerMinute] = useState(0.12)
  const [humanHourlyRate, setHumanHourlyRate] = useState(25)

  // Get filtered data based on selected agent
  const data = AGENT_DATA[agent]
  const callVolumeData = getCallVolumeData(agent)

  const totalInbound = callVolumeData.reduce((sum, d) => sum + d.inbound, 0)
  const totalOutbound = callVolumeData.reduce((sum, d) => sum + d.outbound, 0)

  const chartConfig = {
    inbound: { label: "Inbound", color: "#7c3aed" },
    outbound: { label: "Outbound", color: "#14b8a6" },
  }

  const sentimentData = [
    { label: "Positive", value: data.sentiment.positive, color: "#10b981" },
    { label: "Neutral", value: data.sentiment.neutral, color: "#f59e0b" },
    { label: "Negative", value: data.sentiment.negative, color: "#ef4444" },
  ]

  const callDistribution = [
    { name: "Inbound", value: data.callsInbound, percentage: Math.round((data.callsInbound / data.totalCalls) * 100) },
    { name: "Outbound", value: data.callsOutbound, percentage: Math.round((data.callsOutbound / data.totalCalls) * 100) },
  ]

  // Cost calculations (always global)
  const globalData = AGENT_DATA.all
  const totalAICost = globalData.minutesUsed * costPerMinute
  const equivalentHumanHours = globalData.minutesUsed / 60
  const humanCostEquivalent = equivalentHumanHours * humanHourlyRate
  const savings = humanCostEquivalent - totalAICost

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background p-6 gap-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Analytics</h1>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-2">
          {[
            { label: "Today", value: "today" },
            { label: "Last 7 days", value: "7days" },
            { label: "Last 30 days", value: "30days" },
            { label: "Custom", value: "custom" },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setDateRange(item.value as DateRange)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                dateRange === item.value
                  ? "bg-violet text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative inline-flex">
          <select
            value={agent}
            onChange={(e) => setAgent(e.target.value as Agent)}
            className="px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-foreground appearance-none cursor-pointer border border-transparent hover:border-border transition-all pr-8"
          >
            <option value="all">All agents</option>
            <option value="ari">Ari — Receptionist</option>
            <option value="max">Max — Lead Qualifier</option>
            <option value="zoe">Zoe — Appointment Setter</option>
          </select>
          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        </div>
      </div>

      {/* Section 1: KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total calls" value={data.totalCalls} delta={{ value: 12, isPositive: true }} />
        <StatCard label="Avg call duration" value={data.avgDuration} delta={{ value: 4, isPositive: false }} />
        <StatCard label="Success rate" value={`${data.successRate}%`} delta={{ value: 3, isPositive: true }} />
        <StatCard label="Transfer rate" value={`${data.transferRate}%`} subtitle="calls handed to human" delta={{ value: 2, isPositive: false }} />
        <StatCard label="First call resolution" value={`${data.fcr}%`} subtitle="resolved without callback" delta={{ value: 5, isPositive: true }} />
        <StatCard label="Minutes used" subtitle={`${data.minutesLimit - data.minutesUsed} min remaining`} delta={{ value: 0, isPositive: false }}>
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">{data.minutesUsed} / {data.minutesLimit}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full transition-colors",
                  data.minutesUsed > data.minutesLimit * 0.95 ? "bg-red-500" : data.minutesUsed > data.minutesLimit * 0.8 ? "bg-amber-500" : "bg-violet"
                )}
                style={{ width: `${(data.minutesUsed / data.minutesLimit) * 100}%` }}
              />
            </div>
          </div>
        </StatCard>
      </div>

      {/* Section 2: Call Volume Chart */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Call volume</h2>
            <p className="text-sm text-muted-foreground">Inbound vs outbound calls over time</p>
          </div>
          <div className="flex gap-3">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Inbound</p>
              <p className="text-lg font-bold text-violet">{totalInbound}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Outbound</p>
              <p className="text-lg font-bold text-teal-400">{totalOutbound}</p>
            </div>
          </div>
        </div>

        <ChartContainer config={chartConfig} className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={callVolumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="date" stroke="var(--color-muted-foreground)" style={{ fontSize: "12px" }} />
              <YAxis stroke="var(--color-muted-foreground)" style={{ fontSize: "12px" }} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Legend />
              <Bar dataKey="inbound" fill="#7c3aed" radius={[8, 8, 0, 0]} />
              <Bar dataKey="outbound" fill="#14b8a6" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Section 3: Two Column Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 bg-card border border-border rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Caller sentiment</h2>
            <p className="text-sm text-muted-foreground">Breakdown of sentiment analysis</p>
          </div>
          <div className="space-y-4">
            {sentimentData.map((item) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">{item.label}</span>
                  <span className="text-sm font-semibold text-foreground">{item.value}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground border-t border-border pt-4">Derived from call transcript analysis</p>
        </div>

        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-6 space-y-6 flex flex-col">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Inbound vs outbound</h2>
            <p className="text-sm text-muted-foreground">Call distribution</p>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <ChartContainer config={{ inbound: { color: "#7c3aed" }, outbound: { color: "#14b8a6" } }} className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={callDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2} dataKey="value">
                    <Cell fill="#7c3aed" />
                    <Cell fill="#14b8a6" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>
          <div className="space-y-2 border-t border-border pt-4">
            {callDistribution.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.name === "Inbound" ? "#7c3aed" : "#14b8a6" }} />
                <span className="text-sm text-muted-foreground">
                  {item.name} <span className="font-semibold text-foreground">{item.value}</span> ({item.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 4: Peak Hours Heatmap */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Peak call hours</h2>
          <p className="text-sm text-muted-foreground">When your agents receive the most calls</p>
        </div>
        <PeakHoursHeatmap />
      </div>

      {/* Section 5: Agent Performance - MODE 1 (All Agents) or MODE 2 (Single Agent) */}
      {agent === "all" ? (
        // MODE 1: All Agents - Show performance table + Agent Comparison
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Agent performance</h2>
              <p className="text-sm text-muted-foreground">Performance metrics by agent</p>
            </div>
            <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-medium hover:bg-muted/80 hover:text-foreground transition-colors">
              <Download size={12} />
              Export CSV
            </button>
          </div>
          <AgentPerformanceTable selectedAgent={agent} onSelectAgent={setAgent} />

          {/* Grouped bar chart + Radar chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6 border-t border-border">
            {/* Grouped bar chart */}
            <div>
              <p className="text-sm font-medium text-foreground mb-4">Performance Metrics by Agent</p>
              <ChartContainer
                config={{
                  ari: { label: "Ari", color: "#7c3aed" },
                  max: { label: "Max", color: "#0ea5e9" },
                  zoe: { label: "Zoe", color: "#10b981" },
                }}
                className="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agentComparisonData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="metric" stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} />
                    <YAxis stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Legend />
                    <Bar dataKey="ari" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="max" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="zoe" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>

            {/* Radar chart */}
            <div>
              <p className="text-sm font-medium text-foreground mb-4">Capability Radar</p>
              <ChartContainer
                config={{
                  ari: { label: "Ari", color: "#7c3aed" },
                  max: { label: "Max", color: "#0ea5e9" },
                  zoe: { label: "Zoe", color: "#10b981" },
                }}
                className="h-64"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--color-border)" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "var(--color-muted-foreground)", fontSize: 10 }} />
                    <Radar name="Ari" dataKey="ari" stroke="#7c3aed" fill="#7c3aed" fillOpacity={0.3} />
                    <Radar name="Max" dataKey="max" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.3} />
                    <Radar name="Zoe" dataKey="zoe" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
          </div>

          {/* Best performer highlight */}
          <div className="flex items-center justify-center gap-2 pt-4 border-t border-border">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold" style={{ background: "#7c3aed33", border: "1px solid #7c3aed40" }}>
              <span style={{ color: "#7c3aed" }}>A</span>
            </div>
            <span className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Ari</span> is the top performer with 91% success rate and 78% FCR
            </span>
          </div>
        </div>
      ) : (
        // MODE 2: Single Agent - Show Agent Report Card
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Agent Report Card Header */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            {/* Header with avatar, name, role, status */}
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div
                  className="w-16 h-16 rounded-lg flex items-center justify-center text-white text-xl font-bold flex-shrink-0"
                  style={{
                    background: agent === "ari" ? "#7c3aed33" : agent === "max" ? "#0ea5e933" : "#10b98133",
                    border: `2px solid ${agent === "ari" ? "#7c3aed" : agent === "max" ? "#0ea5e9" : "#10b981"}`,
                  }}
                >
                  <span style={{ color: agent === "ari" ? "#7c3aed" : agent === "max" ? "#0ea5e9" : "#10b981" }}>
                    {agent.toUpperCase()[0]}
                  </span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-foreground">
                    {agent === "ari" ? "Ari" : agent === "max" ? "Max" : "Zoe"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {agent === "ari" ? "Receptionist" : agent === "max" ? "Lead Qualifier" : "Appointment Setter"}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="inline-flex px-2 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-500 border border-green-500/20">
                      Active
                    </span>
                    <span className="text-xs text-muted-foreground">Last active: 2m ago</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setAgent("all")}
                className="px-3 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-medium hover:bg-muted/80 hover:text-foreground transition-colors"
              >
                Back to All
              </button>
            </div>

            {/* KPI Row */}
            <div className="border-t border-border pt-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Total Calls</p>
                  <p className="text-xl font-bold text-foreground">{data.totalCalls}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Success Rate</p>
                  <p className="text-xl font-bold text-foreground">{data.successRate}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Avg Duration</p>
                  <p className="text-xl font-bold text-foreground">{data.avgDuration}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Transfer Rate</p>
                  <p className="text-xl font-bold text-foreground">{data.transferRate}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">FCR %</p>
                  <p className="text-xl font-bold text-foreground">{data.fcr}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sentiment Score</p>
                  <p className="text-xl font-bold text-foreground">{((data.sentiment.positive * 1 + data.sentiment.neutral * 0.5) / (data.sentiment.positive + data.sentiment.neutral + data.sentiment.negative)).toFixed(2)}/1.0</p>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Trend - Success Rate & FCR over 7 days */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Performance Trend</h3>
            <p className="text-sm text-muted-foreground">Success Rate and FCR % over last 7 days</p>
            <ChartContainer
              config={{
                successRate: { label: "Success Rate", color: "#7c3aed" },
                fcr: { label: "FCR %", color: "#14b8a6" },
              }}
              className="h-64"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={getAgentTrendData(agent)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="day" stroke="var(--color-muted-foreground)" style={{ fontSize: "12px" }} />
                  <YAxis stroke="var(--color-muted-foreground)" style={{ fontSize: "12px" }} domain={[0, 100]} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Line type="monotone" dataKey="successRate" stroke="#7c3aed" strokeWidth={2} dot={{ fill: "#7c3aed", r: 4 }} />
                  <Line type="monotone" dataKey="fcr" stroke="#14b8a6" strokeWidth={2} dot={{ fill: "#14b8a6", r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

          {/* KB Performance - Full Width Card */}
          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            <div className="flex items-center gap-2">
              <BookOpen size={18} className="text-violet" />
              <h3 className="text-lg font-semibold text-foreground">KB Performance</h3>
            </div>

            {/* Main content: KPIs + Chart side by side on large screens */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: KPI metrics */}
              <div className="lg:col-span-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">KB Hit Rate</p>
                    <p className="text-xl font-bold text-foreground">{data.kbHitRate}%</p>
                    <p className="text-xs text-green-500 mt-1">+2% vs yesterday</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">KB Miss Rate</p>
                    <p className="text-xl font-bold text-foreground">{100 - data.kbHitRate}%</p>
                    <p className="text-xs text-red-500 mt-1">-2% vs yesterday</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">Avg Retrieval</p>
                    <p className="text-xl font-bold text-foreground">142ms</p>
                    <p className="text-xs text-green-500 mt-1">-8ms vs yesterday</p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">Total Queries</p>
                    <p className="text-xl font-bold text-foreground">{data.kbQueries}</p>
                    <p className="text-xs text-green-500 mt-1">+12 vs yesterday</p>
                  </div>
                </div>
              </div>

              {/* Right: Horizontal bar chart */}
              <div className="lg:col-span-7">
                <p className="text-sm font-medium text-foreground mb-3">Queries by Source Type</p>
                <ChartContainer
                  config={{ queries: { color: "#7c3aed" } }}
                  className="h-44"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { source: "URL", queries: 34 },
                        { source: "PDF", queries: 28 },
                        { source: "DOCX", queries: 18 },
                        { source: "Q&A", queries: 12 },
                      ]}
                      layout="vertical"
                      margin={{ left: 10, right: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" horizontal={true} vertical={false} />
                      <XAxis type="number" stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} />
                      <YAxis type="category" dataKey="source" width={45} stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="queries" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>
            </div>

            {/* Bottom: Top KB Sources + KB Miss Log side by side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-border">
              {/* Top 3 KB sources */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">Top KB Sources</p>
                <div className="space-y-2">
                  {data.kbTopQueries.slice(0, 3).map((q, i) => (
                    <div key={i} className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-lg">
                      <span className="text-sm text-foreground">{q.source}</span>
                      <span className="text-sm font-semibold text-foreground">{q.hits} queries</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* KB Miss Log */}
              <div className="space-y-3">
                <p className="text-sm font-medium text-foreground">KB Miss Log</p>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {data.kbMisses.length > 0 ? data.kbMisses.map((m, i) => (
                    <div key={i} className="flex items-center justify-between py-2 px-3 bg-red-500/5 border border-red-500/10 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground truncate">{m.query}</p>
                        <p className="text-xs text-muted-foreground">{m.timestamp}</p>
                      </div>
                      <button className="flex-shrink-0 ml-2 px-2 py-1 rounded text-xs font-medium bg-violet/10 text-violet hover:bg-violet/20 transition-colors">
                        Add to KB
                      </button>
                    </div>
                  )) : (
                    <p className="text-sm text-muted-foreground py-4 text-center">No recent misses</p>
                  )}
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* Section 6: Usage & Minute Distribution - Integrated Card */}
      <div className="bg-card border border-border rounded-xl p-6">
        {/* Header with usage stats */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Usage & Distribution</h2>
            <p className="text-sm text-muted-foreground mt-1">Billing period usage breakdown by agent</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-3xl font-bold text-foreground">{data.minutesUsed}</p>
              <p className="text-xs text-muted-foreground">mins used</p>
            </div>
            <div className="h-10 w-px bg-border" />
            <div className="text-center">
              <p className="text-3xl font-bold text-muted-foreground">{data.minutesLimit}</p>
              <p className="text-xs text-muted-foreground">plan limit</p>
            </div>
          </div>
        </div>

        {/* Progress bar showing overall usage */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">{((data.minutesUsed / data.minutesLimit) * 100).toFixed(0)}% of plan used</span>
            <span className="text-sm text-muted-foreground">{data.minutesLimit - data.minutesUsed}m remaining</span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div 
              className="h-full rounded-full bg-gradient-to-r from-violet to-cyan-500" 
              style={{ width: `${(data.minutesUsed / data.minutesLimit) * 100}%` }} 
            />
          </div>
        </div>

        {/* Main content: Chart + Agent breakdown */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Stacked Area Chart */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground mb-3">Usage Trend (Cumulative)</p>
            <ChartContainer
              config={{
                ari: { label: "Ari", color: "#8b5cf6" },
                max: { label: "Max", color: "#06b6d4" },
                zoe: { label: "Zoe", color: "#f59e0b" },
              }}
              className="h-56"
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={minuteUsageData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAri" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="colorZoe" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid horizontal={true} vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="day" stroke="var(--color-muted-foreground)" style={{ fontSize: "10px" }} tickLine={false} axisLine={false} interval={4} />
                  <YAxis stroke="var(--color-muted-foreground)" style={{ fontSize: "10px" }} domain={[0, 150]} tickLine={false} axisLine={false} ticks={[0, 50, 100, 150]} width={30} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ReferenceLine y={150} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1} label={{ value: "Limit", position: "right", fill: "#ef4444", fontSize: 10 }} />
                  <Area type="monotone" dataKey="ari" stackId="1" stroke="#8b5cf6" fill="url(#colorAri)" strokeWidth={1.5} dot={false} connectNulls={false} />
                  <Area type="monotone" dataKey="max" stackId="1" stroke="#06b6d4" fill="url(#colorMax)" strokeWidth={1.5} dot={false} connectNulls={false} />
                  <Area type="monotone" dataKey="zoe" stackId="1" stroke="#f59e0b" fill="url(#colorZoe)" strokeWidth={1.5} dot={false} connectNulls={false} />
                  <Line type="monotone" dataKey="ariProj" stroke="#8b5cf6" strokeDasharray="4 3" strokeWidth={1} dot={false} connectNulls={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="maxProj" stroke="#06b6d4" strokeDasharray="4 3" strokeWidth={1} dot={false} connectNulls={false} isAnimationActive={false} />
                  <Line type="monotone" dataKey="zoeProj" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth={1} dot={false} connectNulls={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartContainer>
          </div>

          {/* Agent Breakdown - Vertical list with progress bars */}
          <div className="lg:w-64 flex-shrink-0">
            <p className="text-sm font-medium text-foreground mb-3">By Agent</p>
            <div className="space-y-3">
              {[
                { agent: "Ari", color: "#8b5cf6", minutes: parseFloat((data.minutesUsed * 0.48).toFixed(1)), percentage: 48 },
                { agent: "Max", color: "#06b6d4", minutes: parseFloat((data.minutesUsed * 0.34).toFixed(1)), percentage: 34 },
                { agent: "Zoe", color: "#f59e0b", minutes: parseFloat((data.minutesUsed * 0.18).toFixed(1)), percentage: 18 },
              ].map((item) => (
                <div key={item.agent} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                      <span className="text-sm font-medium text-foreground">{item.agent}</span>
                    </div>
                    <span className="text-sm font-semibold text-foreground">{item.minutes}m</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full" style={{ background: item.color, width: `${item.percentage}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">{item.percentage}% of total usage</p>
                </div>
              ))}
            </div>
            
            {/* Projection pill */}
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border border-border">
              <p className="text-xs text-muted-foreground mb-1">Projected end of period</p>
              <p className="text-lg font-bold text-foreground">149m</p>
              <p className="text-xs text-green-500">Within limit</p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 8: Actions & Integrations (merged from Actions Triggered + Action Layer Performance) - filtered by agent in MODE 2 */}
      {agent !== "all" && (
        <div className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-violet" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">Actions & Integrations</h2>
              <p className="text-sm text-muted-foreground">External actions and integrations triggered by agent</p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <MiniStatCard label="Actions Triggered" value={data.actionsTriggered} />
            <MiniStatCard label="Success Rate" value={`${data.actionSuccessRate}%`} />
            <MiniStatCard label="Failure Rate" value={`${100 - data.actionSuccessRate}%`} />
            <MiniStatCard label="Avg Latency" value={data.avgActionLatency} />
          </div>

          {/* Integration breakdown table */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">Integration Breakdown</p>
            <div className="space-y-2">
              {data.actionBreakdown.map((a, i) => (
                <div key={i} className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-lg">
                  <span className="text-sm text-foreground">{a.action}</span>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-violet" style={{ width: `${(a.count / data.actionsTriggered) * 100}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground w-12">{a.count}</span>
                    </div>
                    <span className={cn(
                      "text-xs font-medium w-12 text-right",
                      a.success >= 95 ? "text-green-500" : a.success >= 90 ? "text-amber-500" : "text-red-500"
                    )}>
                      {a.success}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section 8: Action Layer Performance (filtered by agent) - ONLY in MODE 1 (All Agents) */}
      {agent === "all" && (
        <div className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Zap size={18} className="text-violet" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">Action Layer Performance</h2>
              <p className="text-sm text-muted-foreground">External actions triggered by agents</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
          <MiniStatCard label="Actions Triggered" value={data.actionsTriggered} />
          <MiniStatCard label="Success Rate" value={`${data.actionSuccessRate}%`} />
          <MiniStatCard label="Avg Latency" value={data.avgActionLatency} />
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Action Breakdown</p>
          <div className="space-y-2">
            {data.actionBreakdown.map((a, i) => (
              <div key={i} className="flex items-center gap-4">
                <span className="text-sm text-foreground w-36 truncate">{a.action}</span>
                <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-violet" style={{ width: `${(a.count / data.actionsTriggered) * 100}%` }} />
                </div>
                <span className="text-xs text-muted-foreground w-16 text-right">{a.count} calls</span>
                <span className={cn(
                  "text-xs font-medium w-12 text-right",
                  a.success >= 95 ? "text-green-500" : a.success >= 90 ? "text-amber-500" : "text-red-500"
                )}>
                  {a.success}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Section 12: Cost & ROI (NEVER filtered - always global) */}
      <div className="bg-card border border-border rounded-xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign size={18} className="text-violet" />
            <div>
              <h2 className="text-lg font-semibold text-foreground">Cost & ROI</h2>
              <p className="text-sm text-muted-foreground">AI vs human cost comparison</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">$/min:</span>
              <input
                type="number"
                step="0.01"
                value={costPerMinute}
                onChange={(e) => setCostPerMinute(parseFloat(e.target.value) || 0)}
                className="w-16 px-2 py-1 rounded bg-muted border border-border text-foreground text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Human $/hr:</span>
              <input
                type="number"
                value={humanHourlyRate}
                onChange={(e) => setHumanHourlyRate(parseInt(e.target.value) || 0)}
                className="w-16 px-2 py-1 rounded bg-muted border border-border text-foreground text-xs"
              />
            </div>
          </div>
        </div>

        {/* Cost KPIs */}
        <div className="grid grid-cols-4 gap-4">
          <MiniStatCard label="AI Cost (period)" value={`$${totalAICost.toFixed(2)}`} />
          <MiniStatCard label="Human Equivalent" value={`$${humanCostEquivalent.toFixed(2)}`} />
          <MiniStatCard label="Savings" value={`$${savings.toFixed(2)}`} />
          <MiniStatCard label="ROI" value={`${Math.round((savings / totalAICost) * 100)}%`} />
        </div>

        {/* Cost comparison chart */}
        <ChartContainer
          config={{
            aiCost: { label: "AI Cost", color: "#7c3aed" },
            humanCost: { label: "Human Equivalent", color: "#64748b" },
          }}
          className="h-48"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={costData}>
              <defs>
                <linearGradient id="colorAI" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="day" stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} />
              <YAxis stroke="var(--color-muted-foreground)" style={{ fontSize: "11px" }} tickFormatter={(v) => `$${v}`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="aiCost" stroke="#7c3aed" fill="url(#colorAI)" strokeWidth={2} />
              <Line type="monotone" dataKey="humanCost" stroke="#64748b" strokeDasharray="5 5" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>

        <p className="text-xs text-muted-foreground text-center border-t border-border pt-4">
          Based on {globalData.minutesUsed} minutes of AI usage at ${costPerMinute}/min vs {equivalentHumanHours.toFixed(1)} hours of human labor at ${humanHourlyRate}/hr
        </p>
      </div>
    </div>
  )
}
