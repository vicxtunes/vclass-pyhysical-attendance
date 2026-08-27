'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Periodically re-runs the server component tree so a lecturer watching the
 * verification list sees new submissions without a manual reload. Cheap enough
 * for the prototype; a real app would use Supabase realtime.
 */
export function AutoRefresh({
  intervalMs = 5000,
  enabled = true,
}: {
  intervalMs?: number
  enabled?: boolean
}) {
  const router = useRouter()

  useEffect(() => {
    if (!enabled) return
    const id = setInterval(() => router.refresh(), intervalMs)
    return () => clearInterval(id)
  }, [router, intervalMs, enabled])

  return null
}
