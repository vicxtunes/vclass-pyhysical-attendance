import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { AttendanceRecord, AttendanceStatus } from '@/lib/types'

// Data-access layer for `attendance_records`. RLS scopes every query:
//   - a student reads/inserts only their own rows
//   - a lecturer reads/updates only rows for their own sessions
//   - an admin has full access
// The denormalised columns (student_name, vclass_id, module_name, …) are
// written once at submission time so the verification dashboard never needs to
// join back to `profiles`.

export class DuplicateSubmissionError extends Error {
  constructor() {
    super('You have already submitted attendance for this session.')
    this.name = 'DuplicateSubmissionError'
  }
}

export interface NewPendingRecord {
  session_id: string
  student_id: string
  vclass_id: string
  student_name: string
  module_id: string
  module_name: string
  lecturer_id: string
  student_latitude: number
  student_longitude: number
  lecture_latitude: number
  lecture_longitude: number
  distance_from_lecture: number
  device_information: string | null
}

export async function getRecordForStudentSession(
  sessionId: string,
  studentId: string,
): Promise<AttendanceRecord | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('session_id', sessionId)
    .eq('student_id', studentId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function createPendingRecord(
  input: NewPendingRecord,
): Promise<AttendanceRecord> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .insert({
      ...input,
      attendance_mode: 'physical',
      status: 'pending',
      submitted_at: new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error) {
    // 23505 = unique_violation on (session_id, student_id).
    if ((error as { code?: string }).code === '23505') {
      throw new DuplicateSubmissionError()
    }
    throw error
  }
  return data
}

export async function listRecordsForSession(
  sessionId: string,
): Promise<AttendanceRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('session_id', sessionId)
    .order('submitted_at', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function listRecordsForStudent(
  studentId: string,
): Promise<AttendanceRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function listRecordsForLecturer(
  lecturerId: string,
): Promise<AttendanceRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .eq('lecturer_id', lecturerId)
    .order('submitted_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function listAllRecords(): Promise<AttendanceRecord[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .select('*')
    .order('submitted_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

/**
 * Approve every still-pending submission for a session. Returns how many rows
 * changed. Spec: "Approve All Present" — flag individuals afterwards.
 */
export async function approveAllPending(
  sessionId: string,
  actorId: string,
): Promise<number> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_records')
    .update({
      status: 'approved',
      approved_at: new Date().toISOString(),
      approved_by: actorId,
    })
    .eq('session_id', sessionId)
    .eq('status', 'pending')
    .select('attendance_id')

  if (error) throw error
  return (data ?? []).length
}

/**
 * Set a single record's status. Used by the lecturer's Approve / Flag buttons
 * and by an admin override. `pending` clears the approval metadata.
 */
export async function setRecordStatus(
  attendanceId: string,
  status: AttendanceStatus,
  actorId: string,
): Promise<void> {
  const supabase = await createClient()
  const patch =
    status === 'pending'
      ? { status, approved_at: null, approved_by: null }
      : { status, approved_at: new Date().toISOString(), approved_by: actorId }

  const { error } = await supabase
    .from('attendance_records')
    .update(patch)
    .eq('attendance_id', attendanceId)

  if (error) throw error
}

// ---------------------------------------------------------------------------
// Aggregates for the dashboards (Phase 5).
// ---------------------------------------------------------------------------

export interface StatusCounts {
  submitted: number
  pending: number
  approved: number
  flagged: number
}

export function emptyCounts(): StatusCounts {
  return { submitted: 0, pending: 0, approved: 0, flagged: 0 }
}

export function tallyByModule(
  records: Pick<AttendanceRecord, 'module_id' | 'status'>[],
): Map<string, StatusCounts> {
  const byModule = new Map<string, StatusCounts>()
  for (const r of records) {
    const c = byModule.get(r.module_id) ?? emptyCounts()
    c.submitted += 1
    c[r.status] += 1
    byModule.set(r.module_id, c)
  }
  return byModule
}
