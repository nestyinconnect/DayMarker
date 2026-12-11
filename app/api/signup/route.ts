import { NextResponse } from "next/server"

const OWNER_EMAIL = "nestyinconnect@gmail.com"
const RATE_LIMIT = 3
const RATE_WINDOW_MS = 10 * 60 * 1000
// Best-effort per-isolate throttle; resets when the Worker isolate recycles.
const recentRequests = new Map<string, number[]>()

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isRateLimited(key: string) {
  const now = Date.now()
  const recent = (recentRequests.get(key) ?? []).filter((time) => now - time < RATE_WINDOW_MS)
  if (recent.length >= RATE_LIMIT) {
    recentRequests.set(key, recent)
    return true
  }
  recentRequests.set(key, [...recent, now])
  return false
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (origin && new URL(origin).origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 })
  }

  let input: { name?: unknown; email?: unknown; message?: unknown; website?: unknown }
  try {
    input = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }

  // Honeypot: real users never fill the hidden "website" field.
  if (typeof input.website === "string" && input.website.trim()) {
    return NextResponse.json({ ok: true })
  }

  const name = typeof input.name === "string" ? input.name.trim() : ""
  const email = typeof input.email === "string" ? input.email.trim() : ""
  const message = typeof input.message === "string" ? input.message.trim() : ""
  if (!name || name.length > 100) return NextResponse.json({ error: "Enter your name (up to 100 characters)." }, { status: 400 })
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 })
  if (message.length > 1000) return NextResponse.json({ error: "Keep the note under 1,000 characters." }, { status: 400 })

  const clientKey = request.headers.get("cf-connecting-ip") ?? email.toLowerCase()
  if (isRateLimited(clientKey)) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 })
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error("Sign-up request received but RESEND_API_KEY is not configured")
    return NextResponse.json({ error: "Sign-up requests aren't available right now." }, { status: 503 })
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      from: "DayMarker <onboarding@resend.dev>",
      to: [OWNER_EMAIL],
      reply_to: email,
      subject: `DayMarker access request from ${name}`,
      text: [
        "Someone asked for access to DayMarker.",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Note: ${message || "(none)"}`,
        "",
        `Sent: ${new Date().toISOString()}`,
        "",
        "No account was created. Only the DASHBOARD_USERNAME configured in Cloudflare can sign in.",
      ].join("\n"),
    }),
  })

  if (!response.ok) {
    console.error("Unable to send sign-up email", response.status, await response.text())
    return NextResponse.json({ error: "We couldn't send your request. Please try again later." }, { status: 502 })
  }

  return NextResponse.json({ ok: true })
}
