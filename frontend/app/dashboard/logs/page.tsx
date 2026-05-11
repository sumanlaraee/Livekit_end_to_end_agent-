"use client"

import { useEffect, useState } from "react"
import { ScrollText, Download, Calendar, ExternalLink, Phone, PhoneIncoming, PhoneOutgoing, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { getCallLogs, getCallLogTranscriptDownloadUrl, CallLogSummary } from "@/lib/api/logs"

type Filter = "All Calls" | "Inbound" | "Outbound" | "Missed"
type Outcome = "Lead" | "Booked" | "FAQ" | "Transferred" | "Missed" | "Unknown"
type Sentiment = "Positive" | "Neutral" | "Negative" | "Unknown"

type Direction = "Inbound" | "Outbound" | "Unknown"

const OUTCOME_STYLES: Record<Outcome, string> = {
  Lead:        "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Booked:      "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  FAQ:         "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  Transferred: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Missed:      "bg-red-500/10 text-red-400 border-red-500/20",
  Unknown:     "bg-slate-500/10 text-slate-300 border-slate-500/20",
}

const SENTIMENT_STYLES: Record<Sentiment, string> = {
  Positive: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  Neutral:  "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  Negative: "bg-red-500/10 text-red-400 border-red-500/20",
  Unknown:  "bg-slate-500/10 text-slate-300 border-slate-500/20",
}

const SENTIMENT_ICON: Record<Sentiment, string> = {
  Positive: "😊",
  Neutral:  "😐",
  Negative: "😟",
  Unknown:  "❔",
}

const FILTERS: Filter[] = ["All Calls", "Inbound", "Outbound", "Missed"]

export default function LogsPage() {
  const [activeFilter, setActiveFilter] = useState<Filter>("All Calls")
  const [logs, setLogs] = useState<CallLogSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [transcriptLoadingId, setTranscriptLoadingId] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const fetchLogs = async () => {
    try {
      const fetchedLogs = await getCallLogs()
      setLogs(fetchedLogs)
      setError(null)
    } catch (err) {
      setError('Unable to load call logs. Please refresh.')
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchLogs().finally(() => setLoading(false))
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchLogs()
    setRefreshing(false)
  }

  const filtered = logs.filter((log) => {
    if (activeFilter === "All Calls") return true
    if (activeFilter === "Missed") return log.outcome === "Missed"
    return log.direction === activeFilter
  })

  const openTranscript = (callLogId: string) => {
    const url = getCallLogTranscriptDownloadUrl(callLogId)
    window.open(url, '_blank')
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-border flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-foreground">Call Logs</h1>
          <p className="text-sm text-muted-foreground">Review recorded call summaries and open saved transcripts.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border text-xs text-muted-foreground hover:border-white/20 hover:text-foreground transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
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

      <div className="flex items-center gap-1 px-8 py-3 border-b border-border">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
              activeFilter === filter
                ? "bg-violet/15 text-violet"
                : "text-muted-foreground hover:text-foreground hover:bg-white/5"
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="flex-1 px-8 py-6 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-muted border border-border animate-pulse" />
            <p className="text-sm text-muted-foreground">Loading call logs…</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-sm text-red-600">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-16 h-16 rounded-2xl bg-muted border border-border flex items-center justify-center">
              <ScrollText size={28} className="text-muted-foreground/40" />
            </div>
            <p className="text-sm text-muted-foreground">No call logs found for this filter.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-border overflow-hidden">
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

            {filtered.map((log, index) => (
              <div
                key={log.id}
                className={cn(
                  "grid grid-cols-[140px_1fr_110px_80px_110px_110px_140px_120px] gap-3 px-5 py-4 items-center text-sm transition-colors hover:bg-white/[0.02]",
                  index < filtered.length - 1 && "border-b border-border"
                )}
              >
                <span className="text-muted-foreground font-mono text-xs">{log.caller}</span>
                <span className="text-foreground truncate">{log.agent}</span>
                <div className="flex items-center gap-1.5">
                  {log.direction === "Inbound" ? (
                    <PhoneIncoming size={12} className="text-blue-400 shrink-0" />
                  ) : (
                    <PhoneOutgoing size={12} className="text-emerald-400 shrink-0" />
                  )}
                  <span className={log.direction === "Inbound" ? "text-blue-400" : "text-emerald-400"}>
                    {log.direction}
                  </span>
                </div>
                <span className="text-muted-foreground">{log.duration}</span>
                <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border w-fit", OUTCOME_STYLES[log.outcome as Outcome])}>
                  {log.outcome}
                </span>
                <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border w-fit", SENTIMENT_STYLES[log.sentiment as Sentiment])}>
                  <span className="text-sm">{SENTIMENT_ICON[log.sentiment as Sentiment]}</span>
                  {log.sentiment}
                </span>
                <span className="text-muted-foreground text-xs">{log.dateTime}</span>
                <button
                  disabled={!log.hasTranscript || transcriptLoadingId === log.id}
                  onClick={() => openTranscript(log.id)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors w-fit",
                    log.hasTranscript
                      ? "border-border text-muted-foreground hover:text-foreground hover:border-white/20"
                      : "border-border/50 text-muted-foreground/50 cursor-not-allowed"
                  )}
                >
                  <ExternalLink size={11} />
                  {transcriptLoadingId === log.id ? 'Opening…' : log.hasTranscript ? 'Transcript' : 'No transcript'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
