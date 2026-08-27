import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { listPeriods } from '@/lib/db/enrollment-periods'
import { OpenPeriodForm } from './open-period-form'
import { endPeriodAction } from './actions'

function dateTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default async function AdminPeriodsPage() {
  const profile = await requireRole('admin')
  const periods = await listPeriods()
  const open = periods.find((p) => p.status === 'open') ?? null

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Enrollment Periods</h1>
      <p className="mt-1 text-sm text-gray-500">
        Students choose their modules within the open period. Ending it locks
        their selections; opening a new one makes every student choose again.
      </p>

      <div
        className={`mt-6 rounded-xl border p-4 text-sm ${
          open
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-amber-300 bg-amber-50 text-amber-800'
        }`}
      >
        {open ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong>{open.name}</strong> is open — opened {dateTime(open.opened_at)}.
            </span>
            <form action={endPeriodAction}>
              <button
                type="submit"
                className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                End this period
              </button>
            </form>
          </div>
        ) : (
          'No period is open. Students cannot pick modules or submit attendance until you open one.'
        )}
      </div>

      <OpenPeriodForm disabled={open !== null} />

      <h2 className="mt-8 text-sm font-semibold text-gray-700">All periods</h2>
      {periods.length === 0 ? (
        <p className="mt-2 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-500">
          None yet.
        </p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Opened</th>
                <th className="px-4 py-2 font-medium">Ended</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {periods.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2 text-gray-900">{p.name}</td>
                  <td className="px-4 py-2 capitalize text-gray-500">{p.status}</td>
                  <td className="px-4 py-2 text-gray-600">{dateTime(p.opened_at)}</td>
                  <td className="px-4 py-2 text-gray-600">{dateTime(p.ended_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  )
}
