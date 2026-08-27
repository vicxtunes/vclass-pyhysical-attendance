'use server'

import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth/dal'
import { createModule, updateModule, setModuleActive } from '@/lib/db/modules'
import { adminEnrollStudent, adminUnenrollStudent } from '@/lib/db/enrollments'
import {
  adminAssignLecturer,
  adminUnassignLecturer,
} from '@/lib/db/module-lecturers'

export interface ModuleFormState {
  error?: string
  ok?: boolean
}

const CODE_RE = /^[A-Za-z0-9-]{2,}$/

export async function createModuleAction(
  _prev: ModuleFormState,
  formData: FormData,
): Promise<ModuleFormState> {
  await requireRole('admin')
  const name = String(formData.get('name') ?? '').trim()
  const code = String(formData.get('code') ?? '').trim()

  if (name.length < 2) return { error: 'Enter a module name.' }
  if (!CODE_RE.test(code)) {
    return { error: 'Code should be letters, digits and dashes (e.g. BCS-2607).' }
  }

  try {
    await createModule({ name, code })
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return { error: `A module with code ${code} already exists.` }
    }
    return { error: 'Could not create the module. Please try again.' }
  }

  revalidatePath('/admin/modules')
  return { ok: true }
}

export async function updateModuleAction(
  _prev: ModuleFormState,
  formData: FormData,
): Promise<ModuleFormState> {
  await requireRole('admin')
  const id = String(formData.get('module_id') ?? '')
  const name = String(formData.get('name') ?? '').trim()
  const code = String(formData.get('code') ?? '').trim()

  if (!id) return { error: 'Missing module.' }
  if (name.length < 2) return { error: 'Enter a module name.' }
  if (!CODE_RE.test(code)) {
    return { error: 'Code should be letters, digits and dashes.' }
  }

  try {
    await updateModule(id, { name, code })
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      return { error: `A module with code ${code} already exists.` }
    }
    return { error: 'Could not save the module. Please try again.' }
  }

  revalidatePath('/admin/modules')
  revalidatePath(`/admin/modules/${id}`)
  return { ok: true }
}

export async function toggleModuleActiveAction(formData: FormData) {
  await requireRole('admin')
  const id = String(formData.get('module_id') ?? '')
  const active = formData.get('is_active') === '1'
  if (id) {
    await setModuleActive(id, active)
    revalidatePath('/admin/modules')
    revalidatePath(`/admin/modules/${id}`)
  }
}

export async function enrollAction(formData: FormData) {
  await requireRole('admin')
  const moduleId = String(formData.get('module_id') ?? '')
  const studentId = String(formData.get('student_id') ?? '')
  if (moduleId && studentId) {
    await adminEnrollStudent(studentId, moduleId)
    revalidatePath(`/admin/modules/${moduleId}`)
  }
}

export async function unenrollAction(formData: FormData) {
  await requireRole('admin')
  const moduleId = String(formData.get('module_id') ?? '')
  const studentId = String(formData.get('student_id') ?? '')
  if (moduleId && studentId) {
    await adminUnenrollStudent(studentId, moduleId)
    revalidatePath(`/admin/modules/${moduleId}`)
  }
}

export async function assignLecturerAction(formData: FormData) {
  await requireRole('admin')
  const moduleId = String(formData.get('module_id') ?? '')
  const lecturerId = String(formData.get('lecturer_id') ?? '')
  if (moduleId && lecturerId) {
    await adminAssignLecturer(moduleId, lecturerId)
    revalidatePath(`/admin/modules/${moduleId}`)
  }
}

export async function unassignLecturerAction(formData: FormData) {
  await requireRole('admin')
  const moduleId = String(formData.get('module_id') ?? '')
  const lecturerId = String(formData.get('lecturer_id') ?? '')
  if (moduleId && lecturerId) {
    await adminUnassignLecturer(moduleId, lecturerId)
    revalidatePath(`/admin/modules/${moduleId}`)
  }
}
