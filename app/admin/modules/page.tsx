import Link from 'next/link'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { listAllModules } from '@/lib/db/modules'
import { countEnrollmentsByModule } from '@/lib/db/enrollments'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import { CreateModuleForm } from './create-module-form'
import { toggleModuleActiveAction } from './actions'

export default async function AdminModulesPage() {
  const profile = await requireRole('admin')
  const [modules, period] = await Promise.all([
    listAllModules(),
    getOpenPeriod(),
  ])
  const counts = await countEnrollmentsByModule(modules.map((m) => m.id))

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Modules &amp; Enrollments</h1>
      <p className="mt-1 text-sm text-gray-500">
        Only <strong>active</strong> modules can be picked by students. Enrolled
        counts are for{' '}
        {period ? <strong>{period.name}</strong> : 'the current period'}.
      </p>

      <CreateModuleForm />

      {modules.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-500">
          No modules yet. Add one above.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-2 font-medium">Module</th>
                <th className="px-4 py-2 font-medium">Enrolled</th>
                <th className="px-4 py-2 font-medium">Active</th>
                <th className="px-4 py-2 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {modules.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-2">
                    <p className="text-gray-900">{m.name}</p>
                    <p className="font-mono text-xs text-gray-400">{m.code}</p>
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {counts.get(m.id) ?? 0}
                  </td>
                  <td className="px-4 py-2">
                    <form action={toggleModuleActiveAction}>
                      <input type="hidden" name="module_id" value={m.id} />
                      <input
                        type="hidden"
                        name="is_active"
                        value={m.is_active ? '0' : '1'}
                      />
                      <button
                        type="submit"
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          m.is_active
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        }`}
                      >
                        {m.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </form>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <Link
                      href={`/admin/modules/${m.id}`}
                      className="text-xs font-medium text-gray-600 hover:text-gray-900"
                    >
                      Manage →
                    </Link>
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
