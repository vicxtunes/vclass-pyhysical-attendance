import Link from 'next/link'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { listAllSessions, isSessionLive } from '@/lib/db/sessions'
import { listAllRecords } from '@/lib/db/attendance'
import { listAllModules } from '@/lib/db/modules'
import { listProfilesByRole } from '@/lib/db/profiles'
import { getSystemSettings } from '@/lib/db/settings'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'

export default async function AdminDashboard() {
  const profile = await requireRole('admin')

  const [sessions, records, modules, students, lecturers, settings, period] =
    await Promise.all([
      listAllSessions(),
      listAllRecords(),
      listAllModules(),
      listProfilesByRole('student'),
      listProfilesByRole('lecturer'),
      getSystemSettings(),
      getOpenPeriod(),
    ])

  const liveCount = sessions.filter((s) => isSessionLive(s)).length
  const pending = records.filter((r) => r.status === 'pending').length

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Admin Overview</h1>
      <p className="mt-1 text-sm text-gray-500">Signed in as {profile.full_name}.</p>

      <div
        className={`mt-6 rounded-xl border p-4 text-sm ${
          period
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-amber-300 bg-amber-50 text-amber-800'
        }`}
      >
        {period ? (
          <>
            Enrollment period <strong>{period.name}</strong> is open — students
            can pick modules and submit attendance.
          </>
        ) : (
          <>
            No enrollment period is open. Students cannot pick modules or submit
            attendance.{' '}
            <Link href="/admin/periods" className="underline">
              Open one →
            </Link>
          </>
        )}
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Live sessions" value={String(liveCount)} />
        <Stat label="Sessions (all time)" value={String(sessions.length)} />
        <Stat label="Attendance records" value={String(records.length)} />
        <Stat label="Pending approvals" value={String(pending)} />
        <Stat label="Students" value={String(students.length)} />
        <Stat label="Lecturers" value={String(lecturers.length)} />
      </dl>

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <Card
          href="/admin/sessions"
          title="All attendance sessions"
          body="Every session across all lecturers, with live status and counts."
        />
        <Card
          href="/admin/modules"
          title={`Modules & enrollments (${modules.length})`}
          body="Create modules and manage which students are enrolled."
        />
        <Card
          href="/admin/settings"
          title="System settings"
          body={`Radius ${settings.attendance_radius_m} m · expiry ${settings.session_expiry_minutes} min.`}
        />
        <Card
          href="/admin/reconcile"
          title="Consistency checks"
          body="Run the reconciliation job that validates internal attendance data."
        />
      </section>
    </AppShell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </dt>
      <dd className="mt-1 text-lg font-semibold text-gray-900">{value}</dd>
    </div>
  )
}

function Card({
  href,
  title,
  body,
}: {
  href: string
  title: string
  body: string
}) {
  return (
    <Link
      href={href}
      className="rounded-xl border border-gray-200 bg-white p-4 transition hover:border-gray-400"
    >
      <p className="font-medium text-gray-900">{title}</p>
      <p className="mt-1 text-sm text-gray-500">{body}</p>
    </Link>
  )
}
