'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth/dal'
import { getSessionById, endSession } from '@/lib/db/sessions'
import {
  approveAllPending,
  setRecordStatus,
} from '@/lib/db/attendance'
import type { AttendanceStatus } from '@/lib/types'

async function assertOwnsSession(sessionId: string) {
  const profile = await requireRole('lecturer', 'admin')
  const session = await getSessionById(sessionId)
  if (!session) redirect('/lecturer')
  if (session.lecturer_id !== profile.id && profile.role !== 'admin') {
    redirect('/lecturer')
  }
  return { profile, session }
}

export async function endSessionAction(formData: FormData) {
  const id = String(formData.get('session_id') ?? '')
  await assertOwnsSession(id)
  await endSession(id)
  redirect('/lecturer')
}

export async function approveAllAction(formData: FormData) {
  const id = String(formData.get('session_id') ?? '')
  const { profile } = await assertOwnsSession(id)
  await approveAllPending(id, profile.id)
  revalidatePath(`/lecturer/session/${id}`)
}

const VALID: AttendanceStatus[] = ['pending', 'approved', 'flagged']

export async function setRecordStatusAction(formData: FormData) {
  const sessionId = String(formData.get('session_id') ?? '')
  const recordId = String(formData.get('attendance_id') ?? '')
  const status = String(formData.get('status') ?? '') as AttendanceStatus

  const { profile } = await assertOwnsSession(sessionId)
  if (!VALID.includes(status) || !recordId) {
    revalidatePath(`/lecturer/session/${sessionId}`)
    return
  }

  // RLS ("records: lecturer updates for own sessions") is the real guard; the
  // ownership check above just keeps errors friendly.
  await setRecordStatus(recordId, status, profile.id)
  revalidatePath(`/lecturer/session/${sessionId}`)
}
