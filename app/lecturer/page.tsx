import Link from 'next/link'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { SessionExpiry } from '@/components/session-expiry'
import { getActiveSessionForLecturer } from '@/lib/db/sessions'
import { getLecturerDashboard } from '@/lib/dashboards'

export default async function LecturerDashboard() {
  const profile = await requireRole('lecturer')
  const [activeSession, dashboard] = await Promise.all([
    getActiveSessionForLecturer(profile.id),
    getLecturerDashboard(profile.id),
  ])

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Lecturer Dashboard</h1>
      <p className="mt-1 text-sm text-gray-500">
        Welcome back, {profile.full_name}.
      </p>

      <section className="mt-6">
        {activeSession ? (
          <Link
            href={`/lecturer/session/${activeSession.id}`}
            className="block rounded-xl border border-emerald-300 bg-emerald-50 p-4 transition hover:border-emerald-400"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Active session
              </span>
              <SessionExpiry
                expiresAt={activeSession.expires_at}
                className="text-xs font-medium text-emerald-700"
              />
            </div>
            <p className="mt-1 font-medium text-gray-900">
              {activeSession.module.name}
            </p>
            <p className="text-sm text-gray-600">Room {activeSession.room}</p>
            <p className="mt-2 text-sm font-medium text-emerald-700">
              Open session &amp; verify submissions →
            </p>
          </Link>
        ) : (
          <Link
            href="/lecturer/start"
            className="block rounded-xl border border-gray-900 bg-gray-900 p-4 text-white transition hover:bg-gray-800"
          >
            <p className="font-medium">Start Physical Attendance</p>
            <p className="mt-1 text-sm text-gray-300">
              Pick a module, enter the room, capture your location.
            </p>
          </Link>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-gray-700">Attendance by module</h2>
        {dashboard.perModule.length === 0 ? (
          <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            You are not assigned to any modules yet.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-4 py-2 font-medium">Module</th>
                  <th className="px-4 py-2 font-medium">Teaching</th>
                  <th className="px-4 py-2 font-medium">Enrolled</th>
                  <th className="px-4 py-2 font-medium">Sessions</th>
                  <th className="px-4 py-2 font-medium">Submitted</th>
                  <th className="px-4 py-2 font-medium">Approved</th>
                  <th className="px-4 py-2 font-medium">Flagged</th>
                  <th className="px-4 py-2 font-medium">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dashboard.perModule.map((m) => (
                  <tr key={m.module.id}>
                    <td className="px-4 py-2 text-gray-900">
                      {m.module.name}
                      <span className="ml-2 font-mono text-xs text-gray-400">
                        {m.module.code}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          m.module.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-200 text-gray-600'
                        }`}
                      >
                        {m.module.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-gray-600">{m.enrolled}</td>
                    <td className="px-4 py-2 text-gray-600">{m.sessions}</td>
                    <td className="px-4 py-2 text-gray-600">{m.counts.submitted}</td>
                    <td className="px-4 py-2 text-emerald-700">{m.counts.approved}</td>
                    <td className="px-4 py-2 text-red-700">{m.counts.flagged}</td>
                    <td className="px-4 py-2 text-amber-700">{m.counts.pending}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Recent sessions</h2>
          <Link
            href="/lecturer/history"
            className="text-xs font-medium text-gray-500 hover:text-gray-900"
          >
            View all →
          </Link>
        </div>
        {dashboard.recentSessions.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-6 text-center text-sm text-gray-500">
            No sessions yet.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {dashboard.recentSessions.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/lecturer/session/${s.id}`}
                  className="flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50"
                >
                  <div>
                    <p className="text-gray-900">{s.module.name}</p>
                    <p className="text-xs text-gray-500">
                      Room {s.room} ·{' '}
                      {new Date(s.started_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span className="text-xs capitalize text-gray-400">
                    {s.status}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  )
}
