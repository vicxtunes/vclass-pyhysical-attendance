import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { AttendanceSession, Module } from '@/lib/types'

export type SessionWithModule = AttendanceSession & {
  module: Pick<Module, 'id' | 'name' | 'code'>
}

// A session counts as "live" only while its status is active AND it has not
// passed expires_at. Expiry is checked at read/submit time, not by a
// background job (spec: "session status checked at submission time").
export function isSessionLive(
  session: Pick<AttendanceSession, 'status' | 'expires_at'>,
): boolean {
  return (
    session.status === 'active' && new Date(session.expires_at).getTime() > Date.now()
  )
}

async function attachModule(
  rows: AttendanceSession[],
): Promise<SessionWithModule[]> {
  if (rows.length === 0) return []
  const supabase = await createClient()
  const ids = [...new Set(rows.map((r) => r.module_id))]
  const { data, error } = await supabase
    .from('modules')
    .select('id, name, code')
    .in('id', ids)

  if (error) throw error
  const byId = new Map((data ?? []).map((m) => [m.id, m]))
  return rows.map((r) => ({
    ...r,
    module: byId.get(r.module_id) ?? {
      id: r.module_id,
      name: 'Unknown module',
      code: '',
    },
  }))
}

export async function getSessionById(
  id: string,
): Promise<SessionWithModule | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  return (await attachModule([data]))[0]
}

/** The lecturer's current live session, if any. */
export async function getActiveSessionForLecturer(
  lecturerId: string,
): Promise<SessionWithModule | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('lecturer_id', lecturerId)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString())
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  if (!data) return null
  return (await attachModule([data]))[0]
}

/** Every session the lecturer has run, newest first (Attendance History). */
export async function listSessionsForLecturer(
  lecturerId: string,
): Promise<SessionWithModule[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .eq('lecturer_id', lecturerId)
    .order('started_at', { ascending: false })

  if (error) throw error
  return attachModule(data ?? [])
}

/** Live sessions for any of the given modules (student "available sessions"). */
export async function listLiveSessionsForModules(
  moduleIds: string[],
): Promise<SessionWithModule[]> {
  if (moduleIds.length === 0) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .in('module_id', moduleIds)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString())
    .order('started_at', { ascending: false })

  if (error) throw error
  return attachModule(data ?? [])
}

/** Every session (any status) for the given modules — student history view.
 * Student RLS only returns sessions for modules they're enrolled in. */
export async function listSessionsForModules(
  moduleIds: string[],
): Promise<SessionWithModule[]> {
  if (moduleIds.length === 0) return []
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .in('module_id', moduleIds)
    .order('started_at', { ascending: false })

  if (error) throw error
  return attachModule(data ?? [])
}

/** All sessions across every lecturer (admin only — RLS: is_admin()). */
export async function listAllSessions(): Promise<SessionWithModule[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('attendance_sessions')
    .select('*')
    .order('started_at', { ascending: false })

  if (error) throw error
  return attachModule(data ?? [])
}

export class SessionConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SessionConflictError'
  }
}

export interface CreateSessionInput {
  lecturerId: string
  moduleId: string
  room: string
  latitude: number
  longitude: number
  expiryMinutes: number
}

export async function createSession(
  input: CreateSessionInput,
): Promise<SessionWithModule> {
  const supabase = await createClient()
  const nowIso = new Date().toISOString()

  // Concurrency guard — application-level, not a DB constraint (known
  // prototype simplification, see CLAUDE.md):
  //   1. one live session per lecturer
  //   2. one live session per module + room
  const { data: clashes, error: clashErr } = await supabase
    .from('attendance_sessions')
    .select('id, lecturer_id, module_id, room')
    .eq('status', 'active')
    .gt('expires_at', nowIso)

  if (clashErr) throw clashErr

  for (const c of clashes ?? []) {
    if (c.lecturer_id === input.lecturerId) {
      throw new SessionConflictError(
        'You already have an active attendance session. End it before starting another.',
      )
    }
    if (
      c.module_id === input.moduleId &&
      c.room.trim().toLowerCase() === input.room.trim().toLowerCase()
    ) {
      throw new SessionConflictError(
        'Another active session already exists for this module and room.',
      )
    }
  }

  const expiresAt = new Date(Date.now() + input.expiryMinutes * 60_000)

  const { data, error } = await supabase
    .from('attendance_sessions')
    .insert({
      module_id: input.moduleId,
      lecturer_id: input.lecturerId,
      room: input.room.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      expires_at: expiresAt.toISOString(),
      status: 'active',
      attendance_mode: 'physical',
    })
    .select('*')
    .single()

  if (error) throw error
  return (await attachModule([data]))[0]
}

export async function endSession(id: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('attendance_sessions')
    .update({ status: 'closed' })
    .eq('id', id)

  if (error) throw error
}
