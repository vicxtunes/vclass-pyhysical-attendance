import Link from 'next/link'
import { requireEnrolledStudent } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { StatusBadge } from '@/components/status-badge'
import { getStudentDashboard } from '@/lib/dashboards'

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  })
}

export default async function StudentDashboard() {
  const profile = await requireEnrolledStudent()
  const { perModule, overall, liveSessions, recentRecords, modules } =
    await getStudentDashboard(profile.id)

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-gray-500">
        Welcome back, {profile.full_name}.
      </p>

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label="VClass ID" value={profile.vclass_id ?? '—'} mono />
        <Stat
          label="ID status"
          value={profile.vclass_id_verified ? 'Verified' : 'Self-reported'}
        />
        <Stat
          label="Overall attendance"
          value={`${overall.percentage}%  (${overall.attended}/${overall.totalSessions})`}
        />
      </dl>

      {liveSessions.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-gray-700">
            Live sessions now
          </h2>
          <ul className="mt-2 space-y-2">
            {liveSessions.map((s) => (
              <li
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {s.module.name}
                  </p>
                  <p className="text-xs text-gray-600">Room {s.room}</p>
                </div>
                <Link
                  href="/student/scan"
                  className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                >
                  Scan QR
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-gray-700">My Modules</h2>
        {modules.length === 0 ? (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            You are not enrolled in any modules yet. Ask an administrator to add
            you.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-2 font-medium">Module</th>
                  <th className="px-4 py-2 font-medium">Lectures</th>
                  <th className="px-4 py-2 font-medium">Attended</th>
                  <th className="px-4 py-2 font-medium">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {perModule.map((m) => (
                  <tr key={m.module.id}>
                    <td className="px-4 py-2 text-gray-900">
                      {m.module.name}
                      <span className="ml-2 font-mono text-xs text-gray-400">
                        {m.module.code}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600">{m.totalSessions}</td>
                    <td className="px-4 py-2 text-gray-600">{m.attended}</td>
                    <td className="px-4 py-2 font-medium text-gray-900">
                      {m.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">
            Recent attendance
          </h2>
          <Link
            href="/student/history"
            className="text-xs font-medium text-gray-500 hover:text-gray-900"
          >
            View all →
          </Link>
        </div>
        {recentRecords.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
            No attendance submitted yet.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {recentRecords.map((r) => (
              <li
                key={r.attendance_id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <p className="text-gray-900">{r.module_name}</p>
                  <p className="text-xs text-gray-500">
                    {dateLabel(r.submitted_at)} · {r.attendance_mode}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  )
}

function Stat({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-gray-400">
        {label}
      </dt>
      <dd className={`mt-1 text-sm text-gray-900 ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  )
}
