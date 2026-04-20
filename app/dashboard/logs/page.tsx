"use client"

import { useState } from "react"
import { ScrollText, Download, Calendar, ExternalLink, Phone, PhoneIncoming, PhoneOutgoing } from "lucide-react"
import { cn } from "@/lib/utils"

type Direction = "Inbound" | "Outbound"
type Outcome = "Lead" | "Booked" | "FAQ" | "Transferred" | "Missed"
type Sentiment = "Positive" | "Neutral" | "Negative"
type Filter = "All Calls" | "Inbound" | "Outbound" | "Missed"

interface CallLog {
  id: string
  caller: string
  agent: string
  direction: Direction
  duration: string
  outcome: Outcome
  sentiment: Sentiment
  dateTime: string
}

const DEMO_LOGS: CallLog[] = [
  { id: "cl_001", caller: "+1 (***) ***-4821", agent: "Ari — Receptionist", direction: "Inbound", duration: "3m 42s", outcome: "Booked", sentiment: "Positive", dateTime: "Mar 24, 2026 09:14" },
  { id: "cl_002", caller: "+1 (***) ***-7703", agent: "Max — Lead Qualifier", direction: "Outbound", duration: "1m 58s", outcome: "Lead", sentiment: "Neutral", dateTime: "Mar 24, 2026 09:01" },
  { id: "cl_003", caller: "+1 (***) ***-2291", agent: "Ari — Receptionist", direction: "Inbound", duration: "0m 31s", outcome: "Missed", sentiment: "Negative", dateTime: "Mar 23, 2026 17:45" },
  { id: "cl_004", caller: "+1 (***) ***-5580", agent: "Zoe — Appointment Setter", direction: "Outbound", duration: "5m 12s", outcome: "Booked", sentiment: "Positive", dateTime: "Mar 23, 2026 15:22" },
  { id: "cl_005", caller: "+1 (***) ***-9913", agent: "Ari — Receptionist", direction: "Inbound", duration: "2m 04s", outcome: "FAQ", sentiment: "Neutral", dateTime: "Mar 23, 2026 11:08" },
  { id: "cl_006", caller: "+1 (***) ***-3347", agent: "Max — Lead Qualifier", direction: "Outbound", duration: "4m 27s", outcome: "Transferred", sentiment: "Positive", dateTime: "Mar 22, 2026 14:53" },
]

const OUTCOME_STYLES: Record<Outcome, string> = {
  Lead:        "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Booked:      "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  FAQ:         "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  Transferred: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Missed:      "bg-red-500/10 text-red-400 border-red-500/20",
}

const SENTIMENT_ICON: Record<Sentiment, string> = {
  Positive: "😊",
  Neutral:  "😐",
  Negative: "😟",
}

const FILTERS: Filter[] = ["All Calls", "Inbound", "Outbound", "Missed"]

export default function LogsPage() {
  const [activeFilter, setActiveFilter] = useState<Filter>("All Calls")

  const filtered = DEMO_LOGS.filter((l) => {
    if (activeFilter === "All Calls") return true
    if (activeFilter === "Missed") return l.outcome === "Missed"
    return l.direction === activeFilter
  })

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-border flex-wrap">
        <h1 className="text-xl font-bold text-foreground">Call Logs</h1>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:border-white/20 hover:text-foreground transition-colors">
            <Calendar size={13} />
            Last 7 days
          </button>
          <button className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:border-white/20 hover:text-foreground transition-colors">
            <Download size={13} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Tab filters */}
      <div className="flex items-center gap-1 px-8 py-3 border-b border-border">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
              activeFilter === f
                ? "bg-violet/15 text-violet"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="flex-1 px-8 py-6 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-muted border border-border flex items-center justify-center">
              <ScrollText size={28} className="text-muted-foreground/40" />
            </div>
            <p className="text-sm text-muted-foreground">No call logs found for this filter.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
            {/* Header */}
            <div className="grid grid-cols-[140px_1fr_110px_80px_110px_110px_140px_120px] gap-3 px-5 py-3 bg-white/[0.02] border-b border-border text-xs font-medium text-muted-foreground uppercase tracking-wide">
              <span>Caller</span>
              <span>Agent</span>
              <span>Direction</span>
              <span>Duration</span>
              <span>Outcome</span>
              <span>Sentiment</span>
              <span>Date / Time</span>
              <span>Action</span>
            </div>

            {filtered.map((log, i) => (
              <div
                key={log.id}
                className={cn(
                  "grid grid-cols-[140px_1fr_110px_80px_110px_110px_140px_120px] gap-3 px-5 py-4 items-center text-sm transition-colors hover:bg-white/[0.02]",
                  i < filtered.length - 1 && "border-b border-border"
                )}
              >
                <span className="text-muted-foreground font-mono text-xs">{log.caller}</span>

                <span className="text-foreground truncate">{log.agent}</span>

                <div className="flex items-center gap-1.5">
                  {log.direction === "Inbound"
                    ? <PhoneIncoming size={12} className="text-blue-400 shrink-0" />
                    : <PhoneOutgoing size={12} className="text-emerald-400 shrink-0" />}
                  <span className={log.direction === "Inbound" ? "text-blue-400" : "text-emerald-400"}>
                    {log.direction}
                  </span>
                </div>

                <span className="text-muted-foreground">{log.duration}</span>

                <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border w-fit", OUTCOME_STYLES[log.outcome])}>
                  {log.outcome}
                </span>

                <span className="text-sm">{SENTIMENT_ICON[log.sentiment]} {log.sentiment}</span>

                <span className="text-muted-foreground text-xs">{log.dateTime}</span>

                <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs text-muted-foreground hover:text-foreground hover:border-white/20 transition-colors w-fit">
                  <ExternalLink size={11} />
                  Transcript
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
