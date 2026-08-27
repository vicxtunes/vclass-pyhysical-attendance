'use client'

import { useEffect, useRef, useState } from 'react'

function remainingMs(expiresAt: string) {
  return new Date(expiresAt).getTime() - Date.now()
}

function format(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/**
 * Live "m:ss left" countdown to a session's expiry. Calls `onExpire` once when
 * it reaches zero so a parent can swap to an expired view.
 */
export function SessionExpiry({
  expiresAt,
  className,
  onExpire,
}: {
  expiresAt: string
  className?: string
  onExpire?: () => void
}) {
  // A 1s ticker that just forces a re-render; the remaining time is derived
  // from the clock on every render, so it stays correct after tab sleep.
  const [, setTick] = useState(0)
  const firedRef = useRef(false)

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000)
    return () => clearInterval(id)
  }, [])

  const ms = remainingMs(expiresAt)

  useEffect(() => {
    if (ms <= 0 && !firedRef.current) {
      firedRef.current = true
      onExpire?.()
    }
  }, [ms, onExpire])

  if (ms <= 0) return <span className={className}>Expired</span>
  return <span className={className}>{format(ms)} left</span>
}
