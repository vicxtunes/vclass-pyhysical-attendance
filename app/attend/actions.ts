'use server'

import { revalidatePath } from 'next/cache'
import { requireProfile } from '@/lib/auth/dal'
import { verifySessionToken } from '@/lib/attendance/token'
import { getSessionById, isSessionLive } from '@/lib/db/sessions'
import { isStudentEnrolled } from '@/lib/db/enrollments'
import {
  getRecordForStudentSession,
  createPendingRecord,
  DuplicateSubmissionError,
} from '@/lib/db/attendance'
import { getSystemSettings } from '@/lib/db/settings'
import { haversineMeters, isValidLatLng } from '@/lib/geo'

// All security-relevant checks run here, server-side, and again in the RLS
// policy (migration 0006) — never trust the client. The order matches the
// spec's "Student Workflow" checklist.

export type SubmitErrorKind =
  | 'role'
  | 'token'
  | 'expired'
  | 'session'
  | 'enrollment'
  | 'location'
  | 'radius'
  | 'duplicate'
  | 'unknown'

export type SubmitState =
  | { status: 'idle' }
  | {
      status: 'error'
      kind: SubmitErrorKind
      message: string
      distance?: number
      radius?: number
    }
  | { status: 'success'; moduleName: string; room: string }

export async function submitAttendance(
  _prev: SubmitState,
  formData: FormData,
): Promise<SubmitState> {
  const profile = await requireProfile()

  if (profile.role !== 'student') {
    return {
      status: 'error',
      kind: 'role',
      message: 'Only student accounts can submit physical attendance.',
    }
  }

  const token = String(formData.get('token') ?? '')
  const latitude = Number(formData.get('latitude'))
  const longitude = Number(formData.get('longitude'))
  const locationDenied = formData.get('location_denied') === '1'
  const device = String(formData.get('device') ?? '').slice(0, 500) || null

  if (locationDenied || !isValidLatLng({ latitude, longitude })) {
    return {
      status: 'error',
      kind: 'location',
      message:
        'Location access is required to submit physical attendance. Please enable location permissions and try again.',
    }
  }

  const verified = await verifySessionToken(token)
  if (!verified.ok) {
    return verified.reason === 'expired'
      ? {
          status: 'error',
          kind: 'expired',
          message:
            'This attendance session has expired. Please ask your lecturer to start a new session.',
        }
      : {
          status: 'error',
          kind: 'token',
          message:
            'This QR code is not valid. Scan the code shown on the lecturer’s screen.',
        }
  }

  const session = await getSessionById(verified.claims.sessionId)
  if (!session) {
    return {
      status: 'error',
      kind: 'session',
      message: 'That attendance session could not be found.',
    }
  }

  // Expiry is checked at submission time, not scan time (spec edge case).
  if (!isSessionLive(session)) {
    return {
      status: 'error',
      kind: 'expired',
      message:
        'This attendance session has expired. Please ask your lecturer to start a new session.',
    }
  }

  const enrolled = await isStudentEnrolled(profile.id, session.module_id)
  if (!enrolled) {
    return {
      status: 'error',
      kind: 'enrollment',
      message: `You are not enrolled in ${session.module.name}, so you cannot submit attendance for it.`,
    }
  }

  const existing = await getRecordForStudentSession(session.id, profile.id)
  if (existing) {
    return {
      status: 'error',
      kind: 'duplicate',
      message:
        existing.status === 'flagged'
          ? 'Your attendance for this session was flagged. Ask your lecturer to review it.'
          : 'You have already submitted attendance for this session.',
    }
  }

  const settings = await getSystemSettings()
  const distance = haversineMeters(
    { latitude: session.latitude, longitude: session.longitude },
    { latitude, longitude },
  )

  if (distance > settings.attendance_radius_m) {
    return {
      status: 'error',
      kind: 'radius',
      message:
        'You are outside the allowed attendance area. Please move closer to the lecture location.',
      distance: Math.round(distance),
      radius: settings.attendance_radius_m,
    }
  }

  try {
    await createPendingRecord({
      session_id: session.id,
      student_id: profile.id,
      vclass_id: profile.vclass_id ?? '',
      student_name: profile.full_name ?? '',
      module_id: session.module_id,
      module_name: session.module.name,
      lecturer_id: session.lecturer_id,
      student_latitude: latitude,
      student_longitude: longitude,
      lecture_latitude: session.latitude,
      lecture_longitude: session.longitude,
      distance_from_lecture: distance,
      device_information: device,
    })
  } catch (err) {
    if (err instanceof DuplicateSubmissionError) {
      return { status: 'error', kind: 'duplicate', message: err.message }
    }
    return {
      status: 'error',
      kind: 'unknown',
      message: 'Could not submit your attendance. Please try again.',
    }
  }

  revalidatePath('/student')
  revalidatePath('/student/history')
  return { status: 'success', moduleName: session.module.name, room: session.room }
}
