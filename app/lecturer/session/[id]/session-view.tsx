'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'
import { SessionExpiry } from '@/components/session-expiry'
import { endSessionAction } from './actions'

export function SessionView({
  moduleName,
  moduleCode,
  room,
  expiresAt,
  qrValue,
  sessionId,
}: {
  moduleName: string
  moduleCode: string
  room: string
  expiresAt: string
  qrValue: string
  sessionId: string
}) {
  const router = useRouter()
  const [expired, setExpired] = useState(false)

  const onExpire = useCallback(() => {
    setExpired(true)
    router.refresh()
  }, [router])

  return (
    <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 text-center">
      <h1 className="text-xl font-semibold">{moduleName}</h1>
      <p className="text-sm text-gray-500">
        {moduleCode && <span className="font-mono">{moduleCode}</span>} · Room{' '}
        {room}
      </p>

      <p className="mt-4 text-sm text-gray-600">
        Scan the QR code to submit physical attendance.
      </p>

      <div className="mt-4 flex justify-center">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          {expired ? (
            <div className="flex h-[240px] w-[240px] items-center justify-center text-sm text-gray-400">
              QR expired
            </div>
          ) : (
            <QRCodeSVG value={qrValue} size={240} level="M" marginSize={2} />
          )}
        </div>
      </div>

      <div className="mt-4">
        {expired ? (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            This session has expired. Start a new one to keep taking attendance.
          </p>
        ) : (
          <p className="text-sm text-gray-700">
            Attendance session active —{' '}
            <SessionExpiry
              expiresAt={expiresAt}
              onExpire={onExpire}
              className="font-semibold"
            />
          </p>
        )}
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <form action={endSessionAction}>
          <input type="hidden" name="session_id" value={sessionId} />
          <button
            type="submit"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            {expired ? 'Back to dashboard' : 'End session'}
          </button>
        </form>
      </div>
    </div>
  )
}
