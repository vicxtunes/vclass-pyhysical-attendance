'use server'

import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/auth/dal'
import { listModulesForLecturer } from '@/lib/db/modules'
import { getSystemSettings } from '@/lib/db/settings'
import { createSession, SessionConflictError } from '@/lib/db/sessions'

export interface StartSessionState {
  error?: string
}

export async function startSession(
  _prev: StartSessionState,
  formData: FormData,
): Promise<StartSessionState> {
  const profile = await requireRole('lecturer')

  const moduleId = String(formData.get('module_id') ?? '')
  const room = String(formData.get('room') ?? '').trim()
  const latitude = Number(formData.get('latitude'))
  const longitude = Number(formData.get('longitude'))

  if (!room) return { error: 'Enter the lecture room.' }

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return {
      error:
        'Your location was not captured. Tap "Use my current location" and allow the permission.',
    }
  }

  // Defence in depth: RLS already blocks opening a session for an unassigned
  // module, but check here too so the error is friendly rather than a raw
  // policy violation.
  const modules = await listModulesForLecturer(profile.id)
  if (!modules.some((m) => m.id === moduleId)) {
    return { error: 'Pick one of your assigned modules.' }
  }

  const settings = await getSystemSettings()

  let sessionId: string
  try {
    const session = await createSession({
      lecturerId: profile.id,
      moduleId,
      room,
      latitude,
      longitude,
      expiryMinutes: settings.session_expiry_minutes,
    })
    sessionId = session.id
  } catch (err) {
    if (err instanceof SessionConflictError) return { error: err.message }
    return { error: 'Could not start the session. Please try again.' }
  }

  redirect(`/lecturer/session/${sessionId}`)
}
