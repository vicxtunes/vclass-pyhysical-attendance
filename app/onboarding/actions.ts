'use server'

import { redirect } from 'next/navigation'
import { requireUser, getCurrentProfile, dashboardPathForRole } from '@/lib/auth/dal'
import { createProfile, updateProfile } from '@/lib/db/profiles'
import { listAllModules } from '@/lib/db/modules'
import { setLecturerModules } from '@/lib/db/module-lecturers'
import { validateVclassId } from '@/lib/validation/vclass-id'

export interface OnboardingState {
  error?: string
  fieldErrors?: {
    full_name?: string
    role?: string
    vclass_id?: string
    module_ids?: string
  }
}

export async function completeOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const user = await requireUser()

  const fullName = String(formData.get('full_name') ?? '').trim()
  const role = String(formData.get('role') ?? '')
  const vclassIdRaw = String(formData.get('vclass_id') ?? '')
  const selectedModuleIds = formData.getAll('module_ids').map(String)

  const fieldErrors: NonNullable<OnboardingState['fieldErrors']> = {}

  if (fullName.length < 2) {
    fieldErrors.full_name = 'Enter your full name.'
  }

  if (role !== 'student' && role !== 'lecturer') {
    fieldErrors.role = 'Choose whether you are a student or a lecturer.'
  }

  // Server-side format validation for the VClass ID — never trust the client
  // alone (CLAUDE.md conventions). Only students carry one.
  let vclassId: string | null = null
  if (role === 'student') {
    const check = validateVclassId(vclassIdRaw)
    if (!check.valid) {
      fieldErrors.vclass_id = check.error
    } else {
      vclassId = check.normalized
    }
  }

  // Lecturers pick the modules they teach (prototype simplification — see
  // migration 0004). Validate the ids against real modules.
  let lecturerModuleIds: string[] = []
  if (role === 'lecturer') {
    const known = new Set((await listAllModules()).map((m) => m.id))
    lecturerModuleIds = [...new Set(selectedModuleIds)].filter((id) => known.has(id))
    if (lecturerModuleIds.length === 0) {
      fieldErrors.module_ids = 'Select at least one module you teach.'
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors }
  }

  const typedRole = role as 'student' | 'lecturer'
  const existing = await getCurrentProfile()

  try {
    if (existing) {
      await updateProfile(user.id, {
        full_name: fullName,
        role: typedRole,
        vclass_id: vclassId,
      })
    } else {
      await createProfile({
        id: user.id,
        google_email: user.email ?? null,
        provider_user_id: user.user_metadata?.provider_id ?? user.id,
        full_name: fullName,
        role: typedRole,
        vclass_id: vclassId,
      })
    }
  } catch (err: unknown) {
    // 23505 = unique_violation. The only user-facing unique constraint here is
    // profiles.vclass_id.
    const code = (err as { code?: string })?.code
    if (code === '23505') {
      return {
        fieldErrors: {
          vclass_id: 'That VClass ID is already registered to another account.',
        },
      }
    }
    return { error: 'Could not save your profile. Please try again.' }
  }

  if (typedRole === 'lecturer') {
    try {
      await setLecturerModules(user.id, lecturerModuleIds)
    } catch {
      return { error: 'Saved your profile, but could not save your modules. Try again.' }
    }
  }

  redirect(dashboardPathForRole(typedRole))
}
