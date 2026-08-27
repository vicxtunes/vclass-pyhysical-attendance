import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { runReconciliation } from '@/lib/reconcile'

export const dynamic = 'force-dynamic'

export default async function AdminReconcilePage() {
  const profile = await requireRole('admin')
  const checks = await runReconciliation()
  const allOk = checks.every((c) => c.ok)

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Consistency Checks</h1>
      <p className="mt-1 text-sm text-gray-500">
        The reconciliation job from the spec’s Integration &amp; Data Sync
        section. This is the template for the eventual two-sided VClass
        reconciliation. Re-run by reloading this page.
      </p>

      <div
        className={`mt-6 rounded-xl border p-4 text-sm ${
          allOk
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-red-300 bg-red-50 text-red-700'
        }`}
      >
        {allOk
          ? 'All checks passed — attendance data is internally consistent.'
          : 'Some checks failed. See details below.'}
      </div>

      <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
        {checks.map((c) => (
          <li key={c.name} className="flex items-start gap-3 px-4 py-3 text-sm">
            <span aria-hidden className={c.ok ? 'text-emerald-600' : 'text-red-600'}>
              {c.ok ? '✓' : '✕'}
            </span>
            <div>
              <p className="text-gray-900">{c.name}</p>
              <p className="text-xs text-gray-500">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </AppShell>
  )
}
