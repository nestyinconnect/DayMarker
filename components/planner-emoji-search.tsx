"use client"

import { useState } from "react"
import { Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type EmojiResult = { emoji: string; label: string }

export function EmojiSearch({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<EmojiResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function search() {
    const term = query.trim()
    if (!term) return setError("Type a word, e.g. cake, temple, doctor.")
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`/api/emojis?q=${encodeURIComponent(term)}`)
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Emoji search failed.")
      setResults(result.emojis)
      if (!result.emojis.length) setError("No emoji found. Try another word.")
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Emoji search failed.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          aria-label="Search emoji"
          placeholder="Search more emoji, e.g. cake, temple"
          value={query}
          maxLength={40}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void search() } }}
        />
        <Button type="button" variant="outline" disabled={loading} onClick={() => void search()}>
          <Search data-icon="inline-start" aria-hidden="true" />{loading ? "…" : "Search"}
        </Button>
      </div>
      {results.length ? (
        <div role="radiogroup" aria-label="Emoji results" className="flex max-h-28 flex-wrap gap-1 overflow-y-auto">
          {results.map((result) => (
            <Button
              key={result.emoji}
              type="button"
              role="radio"
              size="icon-sm"
              variant={value === result.emoji ? "default" : "ghost"}
              aria-checked={value === result.emoji}
              aria-label={result.label}
              title={result.label}
              className="text-base"
              onClick={() => onChange(result.emoji)}
            >
              {result.emoji}
            </Button>
          ))}
        </div>
      ) : null}
      {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
    </div>
  )
}
