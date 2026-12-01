import { useEffect, useState } from 'react'
import { child, get } from 'firebase/database'
import { roomRef } from '@/lib/firebase'

/**
 * One-time look at who is already in a room, for the lobby's "who's here"
 * line. Reads only the presence names already stored for signaling.
 * Returns null while loading or if the read fails (the line is then hidden).
 */
export function useRoomPreview(roomId: string | undefined): string[] | null {
  const [names, setNames] = useState<string[] | null>(null)
  useEffect(() => {
    if (!roomId) return
    let cancelled = false
    get(child(roomRef(roomId), 'participants'))
      .then((snap) => {
        if (cancelled) return
        const val = (snap.exists() ? snap.val() : {}) as Record<string, { name?: string }>
        setNames(Object.values(val).map((p) => p.name ?? 'Guest'))
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [roomId])
  return names
}
