import { NextResponse } from "next/server"

export async function POST() {
  const apiKey = process.env.LIVEKIT_API_KEY
  const apiSecret = process.env.LIVEKIT_API_SECRET
  const wsUrl = process.env.LIVEKIT_URL

  if (!apiKey || !apiSecret || !wsUrl) {
    return NextResponse.json(
      { error: "LiveKit environment variables not configured" },
      { status: 503 }
    )
  }

  try {
    const { AccessToken } = await import("livekit-server-sdk")
    const roomName = `arcian-demo-${Date.now()}`
    const participantName = `user-${Math.random().toString(36).slice(2, 8)}`

    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantName,
      ttl: "10m",
    })

    at.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    })

    const token = await at.toJwt()
    return NextResponse.json({ token, wsUrl, roomName })
  } catch {
    return NextResponse.json(
      { error: "LiveKit SDK not available" },
      { status: 503 }
    )
  }
}
