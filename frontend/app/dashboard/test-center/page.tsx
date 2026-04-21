"use client"

import { useState, useRef } from "react"
import { Phone, PhoneOff, ChevronDown, FlaskConical, Mic } from "lucide-react"
import { cn } from "@/lib/utils"

const AGENTS = [
  { id: "ag_001", name: "Ari — Receptionist" },
  { id: "ag_002", name: "Max — Lead Qualifier" },
  { id: "ag_003", name: "Zoe — Appointment Setter" },
]

type CallState = "idle" | "connecting" | "live" | "ended"

interface TranscriptLine {
  speaker: "Agent" | "You"
  text: string
  ts: string
}

const SIMULATED_LINES: TranscriptLine[] = [
  { speaker: "Agent", text: "Hello! Thanks for calling. How can I help you today?", ts: "0:02" },
  { speaker: "You", text: "Hi, I'd like to book an appointment for next Tuesday.", ts: "0:06" },
  { speaker: "Agent", text: "Of course! Let me check availability for Tuesday. What time works best for you?", ts: "0:10" },
  { speaker: "You", text: "Afternoon, around 2 PM if possible.", ts: "0:15" },
  { speaker: "Agent", text: "2 PM on Tuesday is available. I'll go ahead and book that for you. Can I get your name?", ts: "0:20" },
]

export default function TestCenterPage() {
  const [selectedAgent, setSelectedAgent] = useState(AGENTS[0].id)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [callState, setCallState] = useState<CallState>("idle")
  const [transcript, setTranscript] = useState<TranscriptLine[]>([])
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const simRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const agentName = AGENTS.find((a) => a.id === selectedAgent)?.name ?? ""

  const startCall = () => {
    setCallState("connecting")
    setTranscript([])
    setElapsed(0)
    setTimeout(() => {
      setCallState("live")
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000)
      // Simulate transcript lines
      SIMULATED_LINES.forEach((line, idx) => {
        const t = setTimeout(() => {
          setTranscript((prev) => [...prev, line])
        }, (idx + 1) * 3000)
        simRef.current = t
      })
    }, 1800)
  }

  const endCall = () => {
    setCallState("ended")
    if (timerRef.current) clearInterval(timerRef.current)
    if (simRef.current) clearTimeout(simRef.current)
  }

  const reset = () => {
    setCallState("idle")
    setTranscript([])
    setElapsed(0)
  }

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4 px-8 py-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Test Center</h1>
      </div>

      <div className="flex-1 px-8 py-8 overflow-y-auto flex items-start justify-center">
        <div className="w-full max-w-lg space-y-5">
          {/* Main card */}
          <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet/15 border border-violet/20 flex items-center justify-center">
                <FlaskConical size={18} className="text-violet" />
              </div>
              <div>
                <p className="font-semibold text-foreground text-sm">Test your agent before going live</p>
                <p className="text-xs text-muted-foreground">Select an agent and start a simulated test call</p>
              </div>
            </div>

            {/* Agent selector */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Select Agent</label>
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen((o) => !o)}
                  disabled={callState === "live" || callState === "connecting"}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground hover:border-white/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 rounded-lg bg-violet/20 flex items-center justify-center">
                      <Mic size={11} className="text-violet" />
                    </div>
                    {agentName}
                  </div>
                  <ChevronDown size={15} className="text-muted-foreground" />
                </button>
                {dropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 rounded-xl bg-surface-1 border border-border overflow-hidden z-10 shadow-xl">
                    {AGENTS.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => { setSelectedAgent(a.id); setDropdownOpen(false) }}
                        className={cn(
                          "w-full text-left px-4 py-2.5 text-sm transition-colors",
                          a.id === selectedAgent
                            ? "text-violet bg-violet/10"
                            : "text-foreground hover:bg-white/5"
                        )}
                      >
                        {a.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Call widget */}
            <div className="flex flex-col items-center gap-4 py-4">
              {/* Status ring + button */}
              <div className="relative">
                <div
                  className={cn(
                    "w-20 h-20 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                    callState === "live"
                      ? "border-violet bg-violet/20 ring-pulse"
                      : callState === "connecting"
                      ? "border-yellow-400/60 bg-yellow-400/10 animate-pulse"
                      : callState === "ended"
                      ? "border-border bg-white/5"
                      : "border-border bg-white/5"
                  )}
                >
                  {callState === "live" || callState === "connecting" ? (
                    <button onClick={endCall} className="w-full h-full rounded-full flex items-center justify-center">
                      <PhoneOff size={24} className={callState === "live" ? "text-violet" : "text-yellow-400"} />
                    </button>
                  ) : (
                    <button onClick={callState === "ended" ? reset : startCall} className="w-full h-full rounded-full flex items-center justify-center">
                      <Phone size={24} className="text-muted-foreground" />
                    </button>
                  )}
                </div>

                {/* Waveform bars for live state */}
                {callState === "live" && (
                  <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 flex items-end gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className="w-1 rounded-full bg-violet wave-bar"
                        style={{ height: 4 }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="text-center mt-4">
                {callState === "idle" && (
                  <>
                    <p className="text-sm font-medium text-foreground">Ready to test</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Press the button above to start</p>
                  </>
                )}
                {callState === "connecting" && (
                  <p className="text-sm text-yellow-400 font-medium animate-pulse">Connecting to {agentName}...</p>
                )}
                {callState === "live" && (
                  <>
                    <p className="text-sm font-semibold text-emerald-400">Live — {formatTime(elapsed)}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Speaking with {agentName}</p>
                  </>
                )}
                {callState === "ended" && (
                  <>
                    <p className="text-sm font-medium text-muted-foreground">Call ended — {formatTime(elapsed)}</p>
                    <p className="text-xs text-violet mt-0.5 cursor-pointer hover:underline" onClick={reset}>Start another test</p>
                  </>
                )}
              </div>
            </div>

            {/* Start button (when idle / ended) */}
            {(callState === "idle" || callState === "ended") && (
              <button
                onClick={callState === "ended" ? reset : startCall}
                className="w-full py-3 rounded-xl bg-violet text-white text-sm font-semibold hover:bg-violet-light transition-colors"
              >
                {callState === "ended" ? "Start New Test Call" : "Start Test Call"}
              </button>
            )}
          </div>

          {/* Live transcript */}
          {(callState === "live" || callState === "ended") && transcript.length > 0 && (
            <div className="rounded-2xl bg-card border border-border overflow-hidden">
              <div className="px-5 py-3 border-b border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Live Transcript</p>
              </div>
              <div className="px-5 py-4 space-y-3 max-h-64 overflow-y-auto">
                {transcript.map((line, i) => (
                  <div key={i} className={cn("flex gap-3 text-sm", line.speaker === "You" && "flex-row-reverse")}>
                    <div
                      className={cn(
                        "shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold",
                        line.speaker === "Agent"
                          ? "bg-violet/20 text-violet"
                          : "bg-white/10 text-foreground"
                      )}
                    >
                      {line.speaker === "Agent" ? "A" : "U"}
                    </div>
                    <div className={cn("flex-1 space-y-0.5", line.speaker === "You" && "items-end flex flex-col")}>
                      <p
                        className={cn(
                          "inline-block px-3 py-2 rounded-xl text-sm leading-relaxed max-w-xs",
                          line.speaker === "Agent"
                            ? "bg-muted/50 text-foreground"
                            : "bg-violet/15 text-foreground"
                        )}
                      >
                        {line.text}
                      </p>
                      <span className="text-[10px] text-muted-foreground">{line.ts}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
