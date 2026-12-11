import { NextResponse } from "next/server"

type EmojibaseEntry = { label?: string; unicode?: string; tags?: string[]; group?: number }
type Emoji = { emoji: string; label: string; tags: string[] }

const SOURCE_URL = "https://cdn.jsdelivr.net/npm/emojibase-data@16/en/compact.json"
const COMPONENT_GROUP = 2
let cache: Promise<Emoji[]> | null = null

function loadEmojis() {
  cache ??= fetch(SOURCE_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Emoji source returned ${response.status}`)
      return response.json() as Promise<EmojibaseEntry[]>
    })
    .then((entries) => entries
      .filter((entry) => entry.unicode && entry.label && entry.group !== COMPONENT_GROUP)
      .map((entry) => ({ emoji: entry.unicode!, label: entry.label!, tags: entry.tags ?? [] })))
    .catch((error) => {
      cache = null
      throw error
    })
  return cache
}

function score(item: Emoji, term: string) {
  const label = item.label.toLowerCase()
  if (label === term) return 0
  if (label.startsWith(term)) return 1
  if (label.split(/\s+/).some((word) => word.startsWith(term))) return 2
  if (item.tags.some((tag) => tag.toLowerCase().startsWith(term))) return 3
  if (label.includes(term)) return 4
  return -1
}

export async function GET(request: Request) {
  const term = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? ""
  if (!term || term.length > 40) {
    return NextResponse.json({ error: "Enter a word to search (up to 40 characters)." }, { status: 400 })
  }

  try {
    const emojis = await loadEmojis()
    const results = emojis
      .map((item) => ({ item, rank: score(item, term) }))
      .filter((entry) => entry.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 48)
      .map(({ item }) => ({ emoji: item.emoji, label: item.label }))
    return NextResponse.json({ emojis: results })
  } catch (error) {
    console.error("Emoji search failed", error)
    return NextResponse.json({ error: "Emoji search is unavailable right now." }, { status: 502 })
  }
}
