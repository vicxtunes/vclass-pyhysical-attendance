import 'server-only'
import { createClient } from '@/lib/supabase/server'

/** Lecturer ids assigned to a module (admin module screen). */
export async function listLecturerIdsForModule(
  moduleId: string,
): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('module_lecturers')
    .select('lecturer_id')
    .eq('module_id', moduleId)

  if (error) throw error
  return (data ?? []).map((r) => r.lecturer_id)
}

/** Admin override — assign a lecturer to a module. Idempotent. */
export async function adminAssignLecturer(
  moduleId: string,
  lecturerId: string,
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase.from('module_lecturers').upsert(
    { module_id: moduleId, lecturer_id: lecturerId },
    { onConflict: 'module_id,lecturer_id', ignoreDuplicates: true },
  )
  if (error) throw error
}

export async function adminUnassignLecturer(
  moduleId: string,
  lecturerId: string,
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('module_lecturers')
    .delete()
    .eq('module_id', moduleId)
    .eq('lecturer_id', lecturerId)
  if (error) throw error
}

export async function getLecturerModuleIds(lecturerId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('module_lecturers')
    .select('module_id')
    .eq('lecturer_id', lecturerId)

  if (error) throw error
  return (data ?? []).map((r) => r.module_id)
}

/**
 * Make the lecturer's module assignments exactly `moduleIds` — insert the new
 * ones, delete the ones no longer selected. RLS ("module_lecturers: lecturer
 * manages own", migration 0004) restricts this to the lecturer's own rows.
 */
export async function setLecturerModules(
  lecturerId: string,
  moduleIds: string[],
): Promise<void> {
  const supabase = await createClient()
  const want = new Set(moduleIds)
  const have = new Set(await getLecturerModuleIds(lecturerId))

  const toAdd = [...want].filter((id) => !have.has(id))
  const toRemove = [...have].filter((id) => !want.has(id))

  if (toAdd.length > 0) {
    const { error } = await supabase
      .from('module_lecturers')
      .insert(toAdd.map((module_id) => ({ module_id, lecturer_id: lecturerId })))
    if (error) throw error
  }

  if (toRemove.length > 0) {
    const { error } = await supabase
      .from('module_lecturers')
      .delete()
      .eq('lecturer_id', lecturerId)
      .in('module_id', toRemove)
    if (error) throw error
  }
}
