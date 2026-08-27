import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { StatusBadge } from '@/components/status-badge'
import { verifySessionToken } from '@/lib/attendance/token'
import { getSessionById, isSessionLive } from '@/lib/db/sessions'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import {
  isStudentEnrolled,
  countStudentEnrollmentsInOpenPeriod,
} from '@/lib/db/enrollments'
import { getRecordForStudentSession } from '@/lib/db/attendance'
import { AttendForm } from './attend-form'

// Landing page for a scanned QR code: `/attend?t=<signed token>`. Every check
// here is repeated server-side in the submit action and in RLS.
export default async function AttendPage({
  searchParams,
}: PageProps<'/attend'>) {
  const params = await searchParams
  const token = typeof params.t === 'string' ? params.t : ''
  const profile = await requireProfile()

  const wrap = (children: React.ReactNode) => (
    <AppShell profile={profile}>
      <Link href="/student" className="text-sm text-gray-500 hover:text-gray-900">
        ← Dashboard
      </Link>
      <div className="mt-2">{children}</div>
    </AppShell>
  )

  if (profile.role !== 'student') {
    return wrap(
      <Notice tone="amber" title="Use a student account">
        Physical attendance is submitted by students. You are signed in as a{' '}
        {profile.role}.
      </Notice>,
    )
  }

  // Same gate as the rest of the student app: no module picked for the open
  // period → choose first.
  const period = await getOpenPeriod()
  if (period && (await countStudentEnrollmentsInOpenPeriod(profile.id)) === 0) {
    redirect('/student/modules')
  }

  if (!token) {
    return wrap(
      <Notice tone="amber" title="No attendance code">
        Open your camera on the QR code shown on the lecturer’s screen, or use
        the <Link href="/student/scan" className="underline">in-app scanner</Link>
        .
      </Notice>,
    )
  }

  const verified = await verifySessionToken(token)
  if (!verified.ok) {
    return wrap(
      <Notice tone="red" title="This code isn’t valid">
        {verified.reason === 'expired'
          ? 'This attendance session has expired. Please ask your lecturer to start a new session.'
          : 'The QR code could not be read. Scan the code shown on the lecturer’s screen.'}
      </Notice>,
    )
  }

  const session = await getSessionById(verified.claims.sessionId)
  if (!session || !isSessionLive(session)) {
    return wrap(
      <Notice tone="red" title="Session not active">
        This attendance session has expired. Please ask your lecturer to start a
        new session.
      </Notice>,
    )
  }

  const [enrolled, existing] = await Promise.all([
    isStudentEnrolled(profile.id, session.module_id),
    getRecordForStudentSession(session.id, profile.id),
  ])

  if (!enrolled) {
    return wrap(
      <Notice tone="amber" title="Not enrolled">
        You are not enrolled in {session.module.name}, so you cannot submit
        attendance for it. Ask an administrator to check your enrollment.
      </Notice>,
    )
  }

  if (existing) {
    return wrap(
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center">
        <h1 className="text-lg font-semibold">{session.module.name}</h1>
        <p className="text-sm text-gray-500">Room {session.room}</p>
        <div className="mt-4 flex items-center justify-center gap-2">
          <span className="text-sm text-gray-600">Your attendance:</span>
          <StatusBadge status={existing.status} />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {existing.status === 'pending'
            ? 'Attendance submitted successfully. Waiting for lecturer confirmation.'
            : existing.status === 'approved'
              ? 'Your lecturer confirmed you were present.'
              : 'Your submission was flagged. Ask your lecturer to review it.'}
        </p>
      </div>,
    )
  }

  return wrap(
    <AttendForm
      token={token}
      moduleName={session.module.name}
      moduleCode={session.module.code}
      room={session.room}
    />,
  )
}

function Notice({
  tone,
  title,
  children,
}: {
  tone: 'amber' | 'red'
  title: string
  children: React.ReactNode
}) {
  const styles =
    tone === 'amber'
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : 'border-red-200 bg-red-50 text-red-700'
  return (
    <div className={`rounded-xl border p-4 text-sm ${styles}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{children}</p>
    </div>
  )
}
