import { requireEnrolledStudent } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { StatusBadge } from '@/components/status-badge'
import { listRecordsForStudent } from '@/lib/db/attendance'

function dateTime(iso: string) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default async function StudentHistoryPage() {
  const profile = await requireEnrolledStudent()
  const records = await listRecordsForStudent(profile.id)

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Attendance History</h1>
      <p className="mt-1 text-sm text-gray-500">
        Every physical attendance you have submitted.
      </p>

      {records.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">
          Nothing here yet. Scan a lecturer’s QR code to submit attendance.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-2 font-medium">Module</th>
                <th className="px-4 py-2 font-medium">Submitted</th>
                <th className="px-4 py-2 font-medium">Mode</th>
                <th className="px-4 py-2 font-medium">Distance</th>
                <th className="px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.map((r) => (
                <tr key={r.attendance_id}>
                  <td className="px-4 py-2 text-gray-900">{r.module_name}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {dateTime(r.submitted_at)}
                  </td>
                  <td className="px-4 py-2 capitalize text-gray-600">
                    {r.attendance_mode}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {r.distance_from_lecture == null
                      ? '—'
                      : `${Math.round(r.distance_from_lecture)} m`}
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  )
}
