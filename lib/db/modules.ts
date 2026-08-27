import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { listModuleIdsForStudent } from '@/lib/db/enrollments'
import type { Module } from '@/lib/types'

// Two-step reads (id list, then fetch) rather than embedded-resource selects:
// lib/types.ts is a hand-maintained schema mirror without relationship
// metadata, so `select('modules(*)')` won't type-check. This is a prototype;
// the extra round-trip is not worth a fragile hand-written Relationships map.

export async function listAllModules(): Promise<Module[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from('modules').select('*').order('name')
  if (error) throw error
  return data ?? []
}

/** Modules a student is allowed to pick — active ones only. */
export async function listActiveModules(): Promise<Module[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('modules')
    .select('*')
    .eq('is_active', true)
    .order('name')
  if (error) throw error
  return data ?? []
}

export async function getModuleById(id: string): Promise<Module | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('modules')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export interface ModuleInput {
  name: string
  code: string
  is_active?: boolean
}

/** Admin only (RLS: "modules: admin writes"). */
export async function createModule(input: ModuleInput): Promise<Module> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('modules')
    .insert({
      name: input.name.trim(),
      code: input.code.trim(),
      is_active: input.is_active ?? true,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function updateModule(
  id: string,
  input: ModuleInput,
): Promise<Module> {
  const supabase = await createClient()
  const patch: Partial<Module> = {
    name: input.name.trim(),
    code: input.code.trim(),
  }
  if (input.is_active !== undefined) patch.is_active = input.is_active

  const { data, error } = await supabase
    .from('modules')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return data
}

/** Toggle a module's active flag (admin). */
export async function setModuleActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('modules')
    .update({ is_active: isActive })
    .eq('id', id)
  if (error) throw error
}

async function modulesByIds(ids: string[]): Promise<Module[]> {
  if (ids.length === 0) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('modules')
    .select('*')
    .in('id', ids)
    .order('name')

  if (error) throw error
  return data ?? []
}

export async function listModulesForLecturer(
  lecturerId: string,
): Promise<Module[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('module_lecturers')
    .select('module_id')
    .eq('lecturer_id', lecturerId)

  if (error) throw error
  return modulesByIds((data ?? []).map((r) => r.module_id))
}

/** Modules the student is enrolled in for the currently-open period. */
export async function listModulesForStudent(
  studentId: string,
): Promise<Module[]> {
  const moduleIds = await listModuleIdsForStudent(studentId)
  return modulesByIds(moduleIds)
}
