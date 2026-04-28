"use client"

import { useState, useEffect, useRef } from "react"
import { Bot, User, PhoneOff, Loader2, Play, Mic } from "lucide-react"
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useRoomContext,
} from "@livekit/components-react"
import { ConnectionState, RoomEvent } from "livekit-client"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface LiveCallOverlayProps {
  onClose: () => void
  agentId: string
  agentName: string
  voiceName: string
}

// ─── Main Overlay ─────────────────────────────────────────────────────────────

export function LiveCallOverlay({ onClose, agentId, agentName, voiceName }: LiveCallOverlayProps) {
  const [token, setToken] = useState<string | null>(null)
  const [roomUrl, setRoomUrl] = useState<string | null>(null)
  const [shouldConnect, setShouldConnect] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "fetching" | "ready" | "connected" | "error">("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    async function fetchToken() {
      try {
        setConnectionStatus("fetching")
        const res = await fetch("http://localhost:8000/api/v1/livekit/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentId }),
        })
        if (!res.ok) throw new Error("Failed to fetch LiveKit token")
        const data = await res.json()
        if (!isMounted) return
        if (data.token && data.url) {
          setToken(data.token)
          setRoomUrl(data.url)
          setConnectionStatus("ready")
        } else {
          throw new Error("Invalid token response")
        }
      } catch (error: any) {
        if (!isMounted) return
        setErrorMsg(error.message || "Connection failed")
        setConnectionStatus("error")
      }
    }
    fetchToken()
    return () => { isMounted = false }
  }, [agentId])

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-popover border border-border rounded-2xl overflow-hidden shadow-2xl">

        {/* ── Loading ── */}
        {connectionStatus === "fetching" && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <Loader2 className="w-8 h-8 text-violet animate-spin" />
            <p className="text-sm text-muted-foreground">Authenticating...</p>
          </div>
        )}

        {/* ── Error ── */}
        {connectionStatus === "error" && (
          <div className="flex flex-col items-center justify-center gap-4 py-24">
            <p className="text-red-400 font-medium">Connection Failed</p>
            <p className="text-sm text-muted-foreground text-center px-8">{errorMsg}</p>
            <button onClick={onClose} className="px-4 py-2 bg-muted rounded-lg text-sm hover:bg-muted/80 transition-colors">Close</button>
          </div>
        )}

        {/* ── Ready — "Start Call" prompt ── */}
        {connectionStatus === "ready" && !shouldConnect && (
          <div className="flex flex-col items-center justify-center gap-6 py-24">
            <div className="w-16 h-16 rounded-full bg-violet/20 border border-violet/30 flex items-center justify-center">
              <Bot size={24} className="text-violet" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-foreground">{agentName}</p>
              <p className="text-sm text-muted-foreground">Voice: {voiceName}</p>
            </div>
            <p className="text-sm text-muted-foreground">Agent is ready to connect.</p>
            <button
              onClick={() => { setShouldConnect(true); setConnectionStatus("connected") }}
              className="px-6 py-3 rounded-full bg-violet text-white font-medium hover:opacity-90 transition-opacity flex items-center gap-2"
            >
              <Play size={16} />
              Start Call
            </button>
          </div>
        )}

        {/* ── Connected — full in-call UI ── */}
        {shouldConnect && token && roomUrl && (
          <LiveKitRoom
            audio={true}
            video={false}
            token={token}
            serverUrl={roomUrl}
            connect={true}
            onDisconnected={onClose}
            onMediaDeviceFailure={() => {
              setErrorMsg("Microphone permission denied. Please allow access and try again.")
              setConnectionStatus("error")
              setShouldConnect(false)
            }}
          >
            <RoomAudioRenderer />
            <InCallUI agentName={agentName} voiceName={voiceName} onClose={onClose} />
          </LiveKitRoom>
        )}
      </div>
    </div>
  )
}

// ─── In-Call UI (inside LiveKitRoom context) ───────────────────────────────────

function InCallUI({ agentName, voiceName, onClose }: { agentName: string; voiceName: string; onClose: () => void }) {
  const connectionState = useConnectionState()
  const [callDuration, setCallDuration] = useState(0)
  const [latency] = useState<number | null>(null)
  const transcriptRef = useRef<HTMLDivElement>(null)

  const room = useRoomContext()

  useEffect(() => {
    const onDataReceived = (payload: Uint8Array) => {
      const decoder = new TextDecoder()
      const str = decoder.decode(payload)
      try {
        const msg = JSON.parse(str)
        if (msg.type === "agent_error" && (msg.code === "agent_out_of_credits" || msg.code === "llm_out_of_credits")) {
          toast.error(msg.message)
          onClose()
        }
      } catch (e) {
        // Not a JSON message or not for us
      }
    }

    room.on(RoomEvent.DataReceived, onDataReceived)
    return () => {
      room.off(RoomEvent.DataReceived, onDataReceived)
    }
  }, [room, onClose])

  useEffect(() => {
    const interval = setInterval(() => setCallDuration(d => d + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  const formatDuration = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

  // Use room connection state — voice assistant state only works when an AI agent is present
  const agentStatus =
    connectionState === ConnectionState.Connecting ? "connecting"
    : connectionState === ConnectionState.Connected ? "connected"
    : connectionState === ConnectionState.Reconnecting ? "connecting"
    : "connected"

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-violet/20 border border-violet/30 flex items-center justify-center">
            <Bot size={18} className="text-violet" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{agentName}</p>
            <p className="text-xs text-muted-foreground">Voice: {voiceName}</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-right">
          <div>
            <p className="text-xs text-muted-foreground">Duration</p>
            <p className="text-sm font-mono text-foreground">{formatDuration(callDuration)}</p>
          </div>
          {latency !== null && (
            <div>
              <p className="text-xs text-muted-foreground">Latency</p>
              <p className="text-sm font-mono text-foreground">{latency}ms</p>
            </div>
          )}
        </div>
      </div>

      {/* Orb + Status */}
      <div className="px-6 py-8 flex flex-col items-center gap-4 border-b border-border bg-gradient-to-b from-violet/[0.04] to-transparent">
        <OrbVisualizer status={agentStatus} />
        <p className={cn(
          "text-sm font-medium transition-colors",
          agentStatus === "connecting" && "text-muted-foreground",
          agentStatus === "connected"  && "text-green-400",
          agentStatus === "speaking"   && "text-violet",
          agentStatus === "listening"  && "text-green-400",
        )}>
          {agentStatus === "connecting" && "Connecting..."}
          {agentStatus === "connected"  && "Agent Listening..."}
          {agentStatus === "speaking"   && "Agent speaking..."}
          {agentStatus === "listening"  && "Listening to you..."}
        </p>
      </div>

      {/* Transcript */}
      <div ref={transcriptRef} className="h-64 overflow-y-auto px-6 py-4 space-y-4">
        <p className="text-center text-sm text-muted-foreground py-8">
          Conversation will appear here once the agent is connected.
        </p>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-border flex items-center justify-center">
        <button
          onClick={onClose}
          className="px-6 py-3 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all flex items-center gap-2"
        >
          <PhoneOff size={16} />
          End Call
        </button>
      </div>
    </div>
  )
}

// ─── Glowing Orb with canvas waveform ─────────────────────────────────────────

function OrbVisualizer({ status }: { status: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId: number
    let audioCtx: AudioContext
    let stream: MediaStream
    const W = canvas.width
    const H = canvas.height

    // Idle wave (used when mic not available or as fallback)
    const drawIdle = () => {
      animationId = requestAnimationFrame(drawIdle)
      ctx.clearRect(0, 0, W, H)
      const barCount = 5
      const barW = 5
      const gap = 5
      const totalW = barCount * barW + (barCount - 1) * gap
      const startX = (W - totalW) / 2
      const t = Date.now() / 500
      for (let i = 0; i < barCount; i++) {
        const value = 0.3 + 0.25 * Math.abs(Math.sin(t + i * 0.9))
        const barH = Math.max(4, value * H * 0.55)
        const x = startX + i * (barW + gap)
        const y = (H - barH) / 2
        ctx.fillStyle = "rgba(139, 92, 246, 0.8)"
        ctx.beginPath()
        ctx.roundRect(x, y, barW, barH, 3)
        ctx.fill()
      }
    }

    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then(s => {
        stream = s
        audioCtx = new AudioContext()
        const source = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 16
        source.connect(analyser)
        const data = new Uint8Array(analyser.frequencyBinCount)
        const barCount = 5
        const barW = 5
        const gap = 5
        const totalW = barCount * barW + (barCount - 1) * gap
        const startX = (W - totalW) / 2

        const draw = () => {
          animationId = requestAnimationFrame(draw)
          analyser.getByteFrequencyData(data)
          ctx.clearRect(0, 0, W, H)
          for (let i = 0; i < barCount; i++) {
            const value = data[i] / 255
            const barH = Math.max(4, value * H * 0.7)
            const x = startX + i * (barW + gap)
            const y = (H - barH) / 2
            const g = ctx.createLinearGradient(0, y, 0, y + barH)
            g.addColorStop(0, `rgba(167, 139, 250, ${0.6 + value * 0.4})`)
            g.addColorStop(1, `rgba(139, 92, 246, ${0.4 + value * 0.5})`)
            ctx.fillStyle = g
            ctx.beginPath()
            ctx.roundRect(x, y, barW, barH, 3)
            ctx.fill()
          }
        }
        draw()
      })
      .catch(() => drawIdle())

    return () => {
      cancelAnimationFrame(animationId)
      stream?.getTracks().forEach(t => t.stop())
      audioCtx?.close().catch(() => {})
    }
  }, [])

  return (
    <div className="relative">
      {/* Outer glow ring */}
      <div className={cn(
        "w-24 h-24 rounded-full border-2 flex items-center justify-center transition-all duration-300",
        status === "connecting" && "bg-white/5 border-white/20",
        (status === "connected" || status === "listening") && "bg-green-500/10 border-green-500/30 shadow-[0_0_16px_rgba(34,197,94,0.25)]",
        status === "speaking"   && "bg-violet/20 border-violet shadow-[0_0_20px_rgba(139,92,246,0.5)]",
      )}>
        {status === "connecting" ? (
          <Loader2 size={24} className="text-muted-foreground animate-spin" />
        ) : status === "speaking" ? (
          <canvas ref={canvasRef} width={60} height={40} className="block" />
        ) : (
          // Green mic for "connected" (no agent yet) and "listening"
          <Mic size={28} className="text-green-400" />
        )}
      </div>

      {/* Pulse ring when speaking */}
      {status === "speaking" && (
        <span className="absolute inset-0 rounded-full border border-violet/40 animate-ping" />
      )}

      {/* Gentle pulse ring when mic active */}
      {(status === "connected" || status === "listening") && (
        <span className="absolute inset-0 rounded-full border border-green-500/30 animate-ping" style={{ animationDuration: "2s" }} />
      )}
    </div>
  )
}
