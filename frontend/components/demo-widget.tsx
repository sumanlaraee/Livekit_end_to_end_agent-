"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Phone, PhoneOff, Lock } from "lucide-react"
import { cn } from "@/lib/utils"

type CallStatus = "idle" | "connecting" | "listening" | "speaking" | "ended"

interface TranscriptMessage {
  id: string
  role: "agent" | "user"
  text: string
}

const STATUS_LABELS: Record<CallStatus, string> = {
  idle: "Ready to connect",
  connecting: "Connecting...",
  listening: "Listening...",
  speaking: "Speaking...",
  ended: "Call ended",
}

// Simulated conversation for when LiveKit isn't configured
const SIMULATED_EXCHANGES: Array<{ role: "agent" | "user"; text: string; delay: number }> = [
  {
    role: "agent",
    text: "Hi! I'm Ari, your Arcian AI assistant. I can walk you through our platform, answer questions about voice automation, or schedule a demo. How can I help you today?",
    delay: 1200,
  },
  {
    role: "user",
    text: "Can you tell me what Arcian does?",
    delay: 3500,
  },
  {
    role: "agent",
    text: "Of course! Arcian is an AI voice and chat agent platform that automates your inbound and outbound calls 24/7. We handle lead qualification, appointment scheduling, and customer queries — in 70+ languages — without a single human on shift.",
    delay: 5200,
  },
  {
    role: "user",
    text: "How long does it take to set up?",
    delay: 8000,
  },
  {
    role: "agent",
    text: "Most teams are live within a single business day. You connect your phone system or website, configure your call flow with our no-code builder, and your agent starts handling calls immediately. No engineering needed.",
    delay: 9800,
  },
]

export function DemoWidget() {
  const [status, setStatus] = useState<CallStatus>("idle")
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([])
  const [isLiveKitMode, setIsLiveKitMode] = useState(false)
  const transcriptRef = useRef<HTMLDivElement>(null)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // Scroll transcript to bottom on update
  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight
    }
  }, [transcript])

  // Clear all simulation timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout)
    }
  }, [])

  const addMessage = useCallback((role: "agent" | "user", text: string) => {
    setTranscript((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, role, text },
    ])
  }, [])

  const runSimulation = useCallback(() => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []

    SIMULATED_EXCHANGES.forEach(({ role, text, delay }) => {
      const id = setTimeout(() => {
        if (role === "agent") {
          setStatus("speaking")
          addMessage("agent", text)
          setTimeout(() => setStatus("listening"), 1800)
        } else {
          setStatus("listening")
          addMessage("user", text)
        }
      }, delay)
      timersRef.current.push(id)
    })

    // End call after simulation
    const endId = setTimeout(() => {
      setStatus("ended")
      const resetId = setTimeout(() => {
        setStatus("idle")
        setTranscript([])
      }, 3000)
      timersRef.current.push(resetId)
    }, 14000)
    timersRef.current.push(endId)
  }, [addMessage])

  const startCall = useCallback(async () => {
    setStatus("connecting")
    setTranscript([])

    // Try LiveKit first
    try {
      const res = await fetch("http://localhost:8000/api/v1/livekit/token", { method: "POST" })
      if (res.ok) {
        const data = await res.json()
        if (data.token && data.wsUrl) {
          setIsLiveKitMode(true)
          setStatus("listening")
          addMessage("agent", "Hi! I'm Ari, your Arcian AI assistant. I can tell you about our platform, walk you through a demo, or answer any questions. How can I help?")
          return
        }
      }
    } catch {
      // Fall through to simulation
    }

    // Fallback: run local simulation
    setIsLiveKitMode(false)
    setStatus("listening")
    runSimulation()
  }, [addMessage, runSimulation])

  const endCall = useCallback(() => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
    setStatus("ended")
    const id = setTimeout(() => {
      setStatus("idle")
      setTranscript([])
    }, 2500)
    timersRef.current.push(id)
  }, [])

  const isActive = status !== "idle" && status !== "ended"

  return (
    <section id="demo" className="relative py-24 px-4 sm:px-6 bg-[#0d0d16]">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-[#7c3aed] text-sm font-semibold uppercase tracking-widest mb-3">
            Live Demo
          </p>
          <h2 className="text-4xl sm:text-5xl font-bold text-white text-balance mb-4">
            Talk to Ari — Live
          </h2>
          <p className="text-[#a0a0b8] text-lg">
            No signup. No form. Press call and see Arcian in action.
          </p>
        </div>

        {/* Demo Card */}
        <div className="rounded-3xl bg-[#111118] glow-border-strong overflow-hidden">
          <div className="flex flex-col lg:flex-row min-h-[500px]">

            {/* LEFT — Call UI */}
            <div className="flex-1 flex flex-col items-center justify-center gap-6 p-8 lg:p-12 lg:border-r border-[#1e1e30]">
              {/* Avatar */}
              <div className="relative flex flex-col items-center gap-4">
                <div
                  className={cn(
                    "w-28 h-28 rounded-full flex items-center justify-center text-3xl font-bold text-white transition-all duration-500",
                    "bg-gradient-to-br from-[#7c3aed] to-[#4f46e5]",
                  )}
                  style={
                    status === "speaking"
                      ? { boxShadow: "0 0 0 6px rgba(124,58,237,0.35), 0 0 50px rgba(124,58,237,0.35)" }
                      : { boxShadow: "0 0 24px rgba(124,58,237,0.2)" }
                  }
                  aria-label={`Ari — ${STATUS_LABELS[status]}`}
                >
                  {status === "speaking" ? (
                    <div className="flex items-end gap-[3px] h-6" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className="wave-bar w-[3px] rounded-full bg-white"
                          style={{ animationDelay: `${i * 0.08}s` }}
                        />
                      ))}
                    </div>
                  ) : (
                    <span aria-hidden="true">A</span>
                  )}
                </div>

                <div className="text-center">
                  <p className="text-white font-semibold text-lg">Ari</p>
                  <p className="text-xs text-[#7c3aed] font-medium">Arcian AI Agent</p>
                </div>
              </div>

              {/* Status indicator */}
              <div className="flex items-center gap-2" role="status" aria-live="polite">
                <span
                  className={cn(
                    "w-2 h-2 rounded-full transition-colors duration-300",
                    status === "idle" && "bg-[#3b3b55]",
                    status === "connecting" && "bg-yellow-500 animate-pulse",
                    status === "listening" && "bg-emerald-400 animate-pulse",
                    status === "speaking" && "bg-[#7c3aed] animate-pulse",
                    status === "ended" && "bg-red-500"
                  )}
                  aria-hidden="true"
                />
                <span className="text-[#a0a0b8] text-sm">{STATUS_LABELS[status]}</span>
              </div>

              {/* Call Button */}
              <div className="flex flex-col items-center gap-3">
                {!isActive && status !== "ended" ? (
                  <button
                    onClick={startCall}
                    className="w-16 h-16 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] flex items-center justify-center shadow-[0_0_24px_rgba(124,58,237,0.5)] hover:shadow-[0_0_36px_rgba(124,58,237,0.7)] transition-all duration-300 active:scale-95"
                    aria-label="Start call with Ari"
                  >
                    <Phone className="w-6 h-6 text-white" />
                  </button>
                ) : (
                  <button
                    onClick={endCall}
                    disabled={status === "ended"}
                    className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 disabled:opacity-60 flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.4)] hover:shadow-[0_0_36px_rgba(239,68,68,0.6)] transition-all duration-300 active:scale-95"
                    aria-label="End call"
                  >
                    <PhoneOff className="w-6 h-6 text-white" />
                  </button>
                )}

                <div className="flex items-center gap-1.5 text-[#5a5a78] text-xs">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  <span>Encrypted · No recording stored</span>
                </div>
              </div>
            </div>

            {/* RIGHT — Transcript */}
            <div className="flex-1 flex flex-col p-6 lg:p-8">
              <h3 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">
                Live Transcript
              </h3>

              <div
                ref={transcriptRef}
                className="flex-1 min-h-[300px] max-h-[380px] overflow-y-auto space-y-4"
              >
                {transcript.length === 0 ? (
                  <div className="h-full flex items-center justify-center min-h-[240px]">
                    <p className="text-[#5a5a78] text-sm text-center leading-relaxed max-w-xs">
                      Press the call button to start a live conversation with Ari. Ask her anything about
                      Arcian or let her walk you through a demo for your business.
                    </p>
                  </div>
                ) : (
                  transcript.map((msg) => (
                    <TranscriptBubble key={msg.id} message={msg} />
                  ))
                )}
              </div>

              {/* Footer note */}
              <p className="mt-4 pt-4 border-t border-[#1e1e30] text-[#3b3b55] text-xs text-center">
                {isLiveKitMode
                  ? "Live · Powered by LiveKit · Groq LLaMA · FasterWhisper"
                  : "Interactive demo · Connect LiveKit to go fully live"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function TranscriptBubble({ message }: { message: TranscriptMessage }) {
  const isAgent = message.role === "agent"
  return (
    <div className={cn("flex gap-2", isAgent ? "justify-start" : "justify-end")}>
      {isAgent && (
        <div className="w-2 h-2 rounded-full bg-[#7c3aed] mt-2 shrink-0" aria-hidden="true" />
      )}
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
          isAgent
            ? "bg-[#1a1a28] text-[#e0e0f0] rounded-tl-sm"
            : "bg-[#7c3aed]/20 text-white rounded-tr-sm border border-[#7c3aed]/20"
        )}
      >
        <span
          className={cn(
            "block text-[10px] font-semibold mb-1",
            isAgent ? "text-[#7c3aed]" : "text-[#a0a0b8]"
          )}
        >
          {isAgent ? "Ari" : "You"}
        </span>
        {message.text}
      </div>
    </div>
  )
}
