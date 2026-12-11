"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, MailCheck, Send, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export function SignupForm() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [website, setWebsite] = useState("")
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Unable to send your request.")
      setSent(true)
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : "Unable to send your request.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-foreground">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_12%,oklch(0.88_0.07_82)_0%,transparent_38%),radial-gradient(ellipse_at_90%_88%,oklch(0.84_0.07_154)_0%,transparent_34%)] opacity-70" />
      <Card className="relative w-full max-w-md shadow-xl">
        <CardHeader>
          <span className="mb-4 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {sent ? <MailCheck aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
          </span>
          <CardTitle className="text-2xl">{sent ? "Request sent" : "Request access"}</CardTitle>
          <CardDescription>
            {sent
              ? "Thanks! The owner has been notified and will get back to you by email."
              : "daymark is a private workspace. Send a request and the owner will be in touch."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <Button variant="outline" className="w-full" onClick={() => window.location.assign("/login")}>
              <ArrowLeft data-icon="inline-start" aria-hidden="true" />Back to sign in
            </Button>
          ) : (
            <form onSubmit={handleSubmit}>
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel htmlFor="signup-name">Name</FieldLabel>
                  <Input id="signup-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="signup-email">Email</FieldLabel>
                  <Input id="signup-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="signup-message">Note (optional)</FieldLabel>
                  <textarea
                    id="signup-message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  />
                  <FieldDescription>No account is created. Access is granted by the owner only.</FieldDescription>
                </Field>
                <div aria-hidden="true" className="absolute left-[-10000px] top-auto size-px overflow-hidden">
                  <label htmlFor="signup-website">Website</label>
                  <input id="signup-website" tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
                </div>
                {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
                <Button type="submit" className="h-11 w-full" disabled={submitting}>
                  <Send data-icon="inline-start" aria-hidden="true" />
                  {submitting ? "Sending…" : "Send request"}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  Already have access? <a href="/login" className="text-primary underline-offset-4 hover:underline">Sign in</a>
                </p>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  )
}
