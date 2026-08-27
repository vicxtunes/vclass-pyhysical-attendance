import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import { listActiveModules } from '@/lib/db/modules'
import { listModuleIdsForStudent } from '@/lib/db/enrollments'
import { ModuleSelectionForm } from './module-selection-form'

// NOTE: this page deliberately uses requireRole('student'), NOT
// requireEnrolledStudent — it is the page the gate redirects *to*.
export default async function StudentModulesPage() {
  const profile = await requireRole('student')
  const period = await getOpenPeriod()

  if (!period) {
    return (
      <AppShell profile={profile}>
        <h1 className="text-lg font-semibold">My Modules</h1>
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Module selection is closed right now. An administrator needs to open a
          new enrollment period before you can choose your modules.
        </p>
      </AppShell>
    )
  }

  const [modules, selectedIds] = await Promise.all([
    listActiveModules(),
    listModuleIdsForStudent(profile.id),
  ])
  const mustChoose = selectedIds.length === 0

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">My Modules</h1>
      <p className="mt-1 text-sm text-gray-500">
        Choose the modules you are taking in <strong>{period.name}</strong>. You
        can change this until the period is closed. Your attendance is only
        tracked for modules you select here.
      </p>

      {mustChoose && (
        <p className="mt-4 rounded-lg bg-gray-900 px-3 py-2 text-sm text-white">
          Pick your modules to continue.
        </p>
      )}

      <ModuleSelectionForm
        modules={modules.map((m) => ({ id: m.id, name: m.name, code: m.code }))}
        selectedIds={selectedIds}
        mustChoose={mustChoose}
      />
    </AppShell>
  )
}
