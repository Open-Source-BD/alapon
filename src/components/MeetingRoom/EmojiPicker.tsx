import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { EMOJI_CATEGORIES, ALL_EMOJIS } from '@/lib/emojiData'
import { cn } from '@/lib/utils'

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  className?: string
}

// Dependency-free categorized + searchable emoji picker. Fixed width and square
// cells so emojis never crowd/overlap (the bug this replaces).
export function EmojiPicker({ onSelect, className }: EmojiPickerProps) {
  const [activeCat, setActiveCat] = useState(EMOJI_CATEGORIES[0].id)
  const [query, setQuery] = useState('')

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q) {
      return ALL_EMOJIS.filter(
        (e) => e.keywords.includes(q) || e.char === q
      ).map((e) => e.char)
    }
    const cat = EMOJI_CATEGORIES.find((c) => c.id === activeCat)
    return (cat?.emojis ?? []).map((e) => e.char)
  }, [query, activeCat])

  return (
    <div
      className={cn(
        'w-72 overflow-hidden rounded-2xl border border-hairline-soft bg-canvas shadow-float',
        className
      )}
    >
      {/* Search */}
      <div className="p-2">
        <div className="flex h-10 items-center gap-2 rounded-full bg-cloud px-3">
        <Search className="h-4 w-4 shrink-0 text-steel" aria-hidden />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search emoji"
          aria-label="Search emoji"
          className="w-full bg-transparent text-sm text-ink placeholder:text-steel focus:outline-none"
        />
        </div>
      </div>

      {/* Category tabs (hidden while searching) */}
      {!query && (
        <div className="flex items-center gap-1 border-b border-hairline-soft px-2 pb-2" role="tablist" aria-label="Emoji categories">
          {EMOJI_CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              role="tab"
              aria-selected={c.id === activeCat}
              aria-label={c.label}
              title={c.label}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-focus',
                c.id === activeCat ? 'bg-primary-tint' : 'hover:bg-cloud'
              )}
            >
              {c.icon}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      <div className="grid max-h-48 grid-cols-6 gap-1 overflow-y-auto p-2">
        {results.length === 0 ? (
          <p className="col-span-6 py-6 text-center text-sm text-steel">No emoji match that search</p>
        ) : (
          results.map((emoji, i) => (
            <button
              key={`${emoji}-${i}`}
              onClick={() => onSelect(emoji)}
              aria-label={`Emoji ${emoji}`}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-xl hover:bg-cloud focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
            >
              {emoji}
            </button>
          ))
        )}
      </div>
    </div>
  )
}
