import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { AutoRefresh } from '@/components/auto-refresh'
import { getSessionById, isSessionLive } from '@/lib/db/sessions'
import { listRecordsForSession } from '@/lib/db/attendance'
import { signSessionToken } from '@/lib/attendance/token'
import { env } from '@/lib/env'
import { SessionView } from './session-view'
import { SubmissionsPanel } from './submissions-panel'

export default async function SessionPage({
  params,
}: PageProps<'/lecturer/session/[id]'>) {
  const { id } = await params
  const profile = await requireRole('lecturer', 'admin')

  const session = await getSessionById(id)
  if (!session) notFound()
  if (session.lecturer_id !== profile.id && profile.role !== 'admin') notFound()

  const live = isSessionLive(session)
  const records = await listRecordsForSession(session.id)

  // The QR encodes a deep link carrying a signed, short-lived token — never the
  // raw session id.
  const qrValue = live
    ? `${env.appUrl}/attend?t=${encodeURIComponent(
        await signSessionToken(session.id, new Date(session.expires_at)),
      )}`
    : null

  return (
    <AppShell profile={profile}>
      <Link href="/lecturer" className="text-sm text-gray-500 hover:text-gray-900">
        ← Dashboard
      </Link>

      {live && qrValue ? (
        <SessionView
          moduleName={session.module.name}
          moduleCode={session.module.code}
          room={session.room}
          expiresAt={session.expires_at}
          qrValue={qrValue}
          sessionId={session.id}
        />
      ) : (
        <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6">
          <h1 className="text-lg font-semibold">{session.module.name}</h1>
          <p className="text-sm text-gray-600">Room {session.room}</p>
          <p className="mt-4 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700">
            This attendance session is{' '}
            {session.status === 'closed' ? 'closed' : 'no longer active'}. The QR
            code has stopped working. You can still verify the submissions
            below.
          </p>
          <Link
            href="/lecturer/start"
            className="mt-4 inline-block rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Start a new session
          </Link>
        </div>
      )}

      <SubmissionsPanel sessionId={session.id} records={records} />
      <AutoRefresh enabled={live} intervalMs={5000} />
    </AppShell>
  )
}
