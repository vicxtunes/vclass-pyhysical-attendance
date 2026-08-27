'use server'

import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth/dal'
import { updateSystemSettings } from '@/lib/db/settings'

export interface SettingsState {
  error?: string
  ok?: boolean
}

export async function saveSettings(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const profile = await requireRole('admin')

  const radius = Number(formData.get('attendance_radius_m'))
  const expiry = Number(formData.get('session_expiry_minutes'))

  if (!Number.isFinite(radius) || radius < 10 || radius > 5000) {
    return { error: 'Radius must be between 10 and 5000 metres.' }
  }
  if (!Number.isFinite(expiry) || expiry < 1 || expiry > 240) {
    return { error: 'Session expiry must be between 1 and 240 minutes.' }
  }

  try {
    await updateSystemSettings(
      {
        attendance_radius_m: Math.round(radius),
        session_expiry_minutes: Math.round(expiry),
      },
      profile.id,
    )
  } catch {
    return { error: 'Could not save the settings. Please try again.' }
  }

  revalidatePath('/admin/settings')
  revalidatePath('/admin')
  return { ok: true }
}
