import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import type { Enrollment } from '@/lib/types'

// Thin data-access layer for `enrollments` (student ↔ module ↔ period).
// Enrollment is period-scoped: "is this student taking this module *now*" means
// "in the currently-open period". Reads are RLS-scoped (student sees own,
// lecturer sees taught modules, admin sees all); students may write their own
// rows only for the open period, admins may write anything.

export async function isStudentEnrolled(
  studentId: string,
  moduleId: string,
): Promise<boolean> {
  const period = await getOpenPeriod()
  if (!period) return false

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollments')
    .select('id')
    .eq('student_id', studentId)
    .eq('module_id', moduleId)
    .eq('period_id', period.id)
    .maybeSingle()

  if (error) throw error
  return data !== null
}

/** Module ids the student is enrolled in for the currently-open period. */
export async function listModuleIdsForStudent(studentId: string): Promise<string[]> {
  const period = await getOpenPeriod()
  if (!period) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollments')
    .select('module_id')
    .eq('student_id', studentId)
    .eq('period_id', period.id)

  if (error) throw error
  return (data ?? []).map((r) => r.module_id)
}

export async function countStudentEnrollmentsInOpenPeriod(
  studentId: string,
): Promise<number> {
  return (await listModuleIdsForStudent(studentId)).length
}

/** Enrollment counts per module id, for the currently-open period. */
export async function countEnrollmentsByModule(
  moduleIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  if (moduleIds.length === 0) return counts

  const period = await getOpenPeriod()
  if (!period) return counts

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollments')
    .select('module_id')
    .in('module_id', moduleIds)
    .eq('period_id', period.id)

  if (error) throw error
  for (const row of data ?? []) {
    counts.set(row.module_id, (counts.get(row.module_id) ?? 0) + 1)
  }
  return counts
}

/** Every enrollment for a module in the open period (admin enrollment screen). */
export async function listEnrollmentsForModule(
  moduleId: string,
): Promise<Enrollment[]> {
  const period = await getOpenPeriod()
  if (!period) return []

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollments')
    .select('*')
    .eq('module_id', moduleId)
    .eq('period_id', period.id)
    .order('created_at')

  if (error) throw error
  return data ?? []
}

/**
 * Make the student's module set for the open period exactly `moduleIds`
 * (insert new, delete dropped). RLS restricts this to the student's own rows
 * in the open period and to active modules.
 */
export async function setStudentModulesForOpenPeriod(
  studentId: string,
  moduleIds: string[],
): Promise<void> {
  const period = await getOpenPeriod()
  if (!period) throw new Error('No enrollment period is open.')

  const supabase = await createClient()
  const want = new Set(moduleIds)
  const have = new Set(await listModuleIdsForStudent(studentId))

  const toAdd = [...want].filter((id) => !have.has(id))
  const toRemove = [...have].filter((id) => !want.has(id))

  if (toAdd.length > 0) {
    const { error } = await supabase.from('enrollments').insert(
      toAdd.map((module_id) => ({
        student_id: studentId,
        module_id,
        period_id: period.id,
      })),
    )
    if (error) throw error
  }

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from('enrollments')
      .delete()
      .eq('student_id', studentId)
      .eq('period_id', period.id)
      .in('module_id', toRemove)
    if (error) throw error
  }
}

/** Admin override — enroll a student into the open period. Idempotent. */
export async function adminEnrollStudent(
  studentId: string,
  moduleId: string,
): Promise<void> {
  const period = await getOpenPeriod()
  if (!period) throw new Error('No enrollment period is open.')

  const supabase = await createClient()
  const { error } = await supabase.from('enrollments').upsert(
    { student_id: studentId, module_id: moduleId, period_id: period.id },
    { onConflict: 'student_id,module_id,period_id', ignoreDuplicates: true },
  )
  if (error) throw error
}

export async function adminUnenrollStudent(
  studentId: string,
  moduleId: string,
): Promise<void> {
  const period = await getOpenPeriod()
  if (!period) return

  const supabase = await createClient()
  const { error } = await supabase
    .from('enrollments')
    .delete()
    .eq('student_id', studentId)
    .eq('module_id', moduleId)
    .eq('period_id', period.id)
  if (error) throw error
}
