'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth/dal'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import { listActiveModules } from '@/lib/db/modules'
import { setStudentModulesForOpenPeriod } from '@/lib/db/enrollments'

export interface ModuleSelectionState {
  error?: string
  ok?: boolean
}

export async function saveModuleSelection(
  _prev: ModuleSelectionState,
  formData: FormData,
): Promise<ModuleSelectionState> {
  const profile = await requireRole('student')

  const period = await getOpenPeriod()
  if (!period) {
    return { error: 'Module selection is not open right now.' }
  }

  const active = await listActiveModules()
  const activeIds = new Set(active.map((m) => m.id))
  const selected = [...new Set(formData.getAll('module_ids').map(String))].filter(
    (id) => activeIds.has(id),
  )

  if (selected.length === 0) {
    return { error: 'Select at least one module you are taking this term.' }
  }

  try {
    await setStudentModulesForOpenPeriod(profile.id, selected)
  } catch {
    return { error: 'Could not save your modules. Please try again.' }
  }

  revalidatePath('/student')
  revalidatePath('/student/modules')

  // If this was the forced first selection, drop them onto the dashboard.
  if (formData.get('redirect') === '1') redirect('/student')
  return { ok: true }
}
