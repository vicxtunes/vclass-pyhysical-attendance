import Link from 'next/link'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { listAllSessions, isSessionLive } from '@/lib/db/sessions'
import { listAllRecords } from '@/lib/db/attendance'
import { profilesByIds } from '@/lib/db/profiles'

function dateTime(iso: string) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default async function AdminSessionsPage() {
  const profile = await requireRole('admin')
  const [sessions, records] = await Promise.all([
    listAllSessions(),
    listAllRecords(),
  ])
  const lecturers = await profilesByIds(sessions.map((s) => s.lecturer_id))

  const counts = new Map<string, { submitted: number; approved: number }>()
  for (const r of records) {
    const c = counts.get(r.session_id) ?? { submitted: 0, approved: 0 }
    c.submitted += 1
    if (r.status === 'approved') c.approved += 1
    counts.set(r.session_id, c)
  }

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">All Attendance Sessions</h1>
      <p className="mt-1 text-sm text-gray-500">
        Across every lecturer. Open one to verify or override submissions.
      </p>

      {sessions.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">
          No sessions have been created yet.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-2 font-medium">Module</th>
                <th className="px-4 py-2 font-medium">Lecturer</th>
                <th className="px-4 py-2 font-medium">Room</th>
                <th className="px-4 py-2 font-medium">Started</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Submitted</th>
                <th className="px-4 py-2 font-medium">Approved</th>
                <th className="px-4 py-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessions.map((s) => {
                const c = counts.get(s.id)
                return (
                  <tr key={s.id}>
                    <td className="px-4 py-2 text-gray-900">{s.module.name}</td>
                    <td className="px-4 py-2 text-gray-600">
                      {lecturers.get(s.lecturer_id)?.full_name ?? '—'}
                    </td>
                    <td className="px-4 py-2 text-gray-600">{s.room}</td>
                    <td className="px-4 py-2 text-gray-600">
                      {dateTime(s.started_at)}
                    </td>
                    <td className="px-4 py-2">
                      {isSessionLive(s) ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          live
                        </span>
                      ) : (
                        <span className="capitalize text-gray-500">{s.status}</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-gray-600">{c?.submitted ?? 0}</td>
                    <td className="px-4 py-2 text-emerald-700">
                      {c?.approved ?? 0}
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Link
                        href={`/lecturer/session/${s.id}`}
                        className="text-xs font-medium text-gray-600 hover:text-gray-900"
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  )
}
