import { StatusBadge } from '@/components/status-badge'
import type { AttendanceRecord } from '@/lib/types'
import { approveAllAction, setRecordStatusAction } from './actions'

function time(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function SubmissionsPanel({
  sessionId,
  records,
}: {
  sessionId: string
  records: AttendanceRecord[]
}) {
  const pending = records.filter((r) => r.status === 'pending').length
  const approved = records.filter((r) => r.status === 'approved').length
  const flagged = records.filter((r) => r.status === 'flagged').length

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-gray-700">
          Submissions ({records.length})
        </h2>
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span>{pending} pending</span>
          <span>{approved} approved</span>
          <span>{flagged} flagged</span>
          {pending > 0 && (
            <form action={approveAllAction}>
              <input type="hidden" name="session_id" value={sessionId} />
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                Approve All Present
              </button>
            </form>
          )}
        </div>
      </div>

      {records.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">
          No submissions yet. Students appear here as they scan the QR code.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-2 font-medium">Student</th>
                <th className="px-4 py-2 font-medium">VClass ID</th>
                <th className="px-4 py-2 font-medium">Time</th>
                <th className="px-4 py-2 font-medium">Distance</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.map((r) => (
                <tr key={r.attendance_id}>
                  <td className="px-4 py-2 text-gray-900">{r.student_name}</td>
                  <td className="px-4 py-2 font-mono text-xs text-gray-500">
                    {r.vclass_id}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {time(r.submitted_at)}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {r.distance_from_lecture == null
                      ? '—'
                      : `${Math.round(r.distance_from_lecture)} m`}
                  </td>
                  <td className="px-4 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      {r.status !== 'approved' && (
                        <StatusButton
                          sessionId={sessionId}
                          recordId={r.attendance_id}
                          status="approved"
                          label="Approve"
                          className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                        />
                      )}
                      {r.status !== 'flagged' && (
                        <StatusButton
                          sessionId={sessionId}
                          recordId={r.attendance_id}
                          status="flagged"
                          label="Flag"
                          className="border-red-300 text-red-700 hover:bg-red-50"
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function StatusButton({
  sessionId,
  recordId,
  status,
  label,
  className,
}: {
  sessionId: string
  recordId: string
  status: 'approved' | 'flagged'
  label: string
  className: string
}) {
  return (
    <form action={setRecordStatusAction}>
      <input type="hidden" name="session_id" value={sessionId} />
      <input type="hidden" name="attendance_id" value={recordId} />
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        className={`rounded-md border px-2 py-1 text-xs font-medium transition ${className}`}
      >
        {label}
      </button>
    </form>
  )
}
