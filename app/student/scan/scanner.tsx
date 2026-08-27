'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

const REGION_ID = 'qr-scan-region'

type ScanState =
  | { status: 'idle' }
  | { status: 'starting' }
  | { status: 'scanning' }
  | { status: 'redirecting' }
  | { status: 'error'; message: string }

/** Pull the signed token out of whatever the QR encodes (a full /attend URL or
 * a bare token). Returns null if it doesn't look like our code. */
function extractToken(raw: string): string | null {
  const text = raw.trim()
  try {
    const url = new URL(text)
    const t = url.searchParams.get('t')
    if (t) return t
  } catch {
    // not a URL — fall through
  }
  // A bare JWT: three base64url segments separated by dots.
  if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(text)) return text
  return null
}

export function Scanner() {
  const router = useRouter()
  const [state, setState] = useState<ScanState>({ status: 'idle' })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scannerRef = useRef<any>(null)
  const handledRef = useRef(false)

  const stop = useCallback(async () => {
    const inst = scannerRef.current
    scannerRef.current = null
    if (!inst) return
    try {
      await inst.stop()
      inst.clear()
    } catch {
      // already stopped
    }
  }, [])

  const start = useCallback(async () => {
    handledRef.current = false
    setState({ status: 'starting' })
    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const inst = new Html5Qrcode(REGION_ID)
      scannerRef.current = inst
      await inst.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decoded: string) => {
          if (handledRef.current) return
          const token = extractToken(decoded)
          if (!token) {
            setState({
              status: 'error',
              message: 'That QR code is not an attendance code.',
            })
            return
          }
          handledRef.current = true
          setState({ status: 'redirecting' })
          void stop().then(() =>
            router.push(`/attend?t=${encodeURIComponent(token)}`),
          )
        },
        () => {
          // per-frame decode failure — ignore
        },
      )
      setState({ status: 'scanning' })
    } catch (err) {
      setState({
        status: 'error',
        message:
          err instanceof Error && /permission|NotAllowed/i.test(err.message)
            ? 'Camera access was denied. Enable it for this site and try again.'
            : 'Could not start the camera. You can still open the QR code with your phone’s camera app.',
      })
    }
  }, [router, stop])

  useEffect(() => {
    return () => {
      void stop()
    }
  }, [stop])

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4">
      <div
        id={REGION_ID}
        className="mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-xl bg-gray-100"
      />

      <div className="mt-4 text-center">
        {state.status === 'idle' && (
          <button
            type="button"
            onClick={start}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Start camera
          </button>
        )}
        {state.status === 'starting' && (
          <p className="text-sm text-gray-500">Starting camera…</p>
        )}
        {state.status === 'scanning' && (
          <p className="text-sm text-gray-500">
            Scanning… hold the QR code steady in view.
          </p>
        )}
        {state.status === 'redirecting' && (
          <p className="text-sm text-emerald-700">Code found — opening…</p>
        )}
        {state.status === 'error' && (
          <div className="space-y-2">
            <p className="text-sm text-red-600">{state.message}</p>
            <button
              type="button"
              onClick={start}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
