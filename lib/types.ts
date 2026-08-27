// Hand-maintained mirror of the Supabase schema (supabase/migrations/).
// If the CLI is linked later, replace this with `supabase gen types typescript`.
//
// These MUST be `type` aliases, not `interface`s: only object-literal types get
// the implicit index signature that lets them satisfy @supabase/supabase-js's
// `GenericSchema` constraint. An `interface` here makes every query resolve to
// `never`.

export type UserRole = 'student' | 'lecturer' | 'admin'
export type AttendanceMode = 'online' | 'physical'
export type AttendanceStatus = 'pending' | 'approved' | 'flagged'
export type SessionStatus = 'active' | 'expired' | 'closed'
export type SyncStatus = 'not_synced' | 'synced' | 'sync_failed'

export type Profile = {
  id: string
  auth_provider: string
  provider_user_id: string | null
  google_email: string | null
  full_name: string | null
  role: UserRole
  vclass_id: string | null
  vclass_id_verified: boolean
  created_at: string
  updated_at: string
}

export type Module = {
  id: string
  name: string
  code: string
  is_active: boolean
  created_at: string
}

export type EnrollmentPeriodStatus = 'open' | 'ended'

export type EnrollmentPeriod = {
  id: string
  name: string
  status: EnrollmentPeriodStatus
  opened_at: string
  ended_at: string | null
  opened_by: string | null
  created_at: string
}

export type Enrollment = {
  id: string
  student_id: string
  module_id: string
  period_id: string | null
  created_at: string
}

export type ModuleLecturer = {
  id: string
  module_id: string
  lecturer_id: string
  created_at: string
}

export type AttendanceSession = {
  id: string
  module_id: string
  lecturer_id: string
  room: string
  latitude: number
  longitude: number
  started_at: string
  expires_at: string
  status: SessionStatus
  attendance_mode: AttendanceMode
  created_at: string
}

export type AttendanceRecord = {
  attendance_id: string
  session_id: string
  student_id: string
  vclass_id: string
  student_name: string
  module_id: string
  module_name: string
  lecturer_id: string
  attendance_mode: AttendanceMode
  submitted_at: string
  approved_at: string | null
  approved_by: string | null
  status: AttendanceStatus
  student_latitude: number | null
  student_longitude: number | null
  lecture_latitude: number | null
  lecture_longitude: number | null
  distance_from_lecture: number | null
  device_information: string | null
  created_at: string
  updated_at: string
  sync_status: SyncStatus
  synced_at: string | null
  sync_error: string | null
}

export type SystemSettings = {
  id: number
  attendance_radius_m: number
  session_expiry_minutes: number
  updated_at: string
  updated_by: string | null
}

type TableShape<R> = {
  Row: R
  Insert: Partial<R>
  Update: Partial<R>
  Relationships: []
}

export type Database = {
  public: {
    Tables: {
      profiles: TableShape<Profile>
      modules: TableShape<Module>
      enrollments: TableShape<Enrollment>
      enrollment_periods: TableShape<EnrollmentPeriod>
      module_lecturers: TableShape<ModuleLecturer>
      attendance_sessions: TableShape<AttendanceSession>
      attendance_records: TableShape<AttendanceRecord>
      system_settings: TableShape<SystemSettings>
    }
    Views: { [_ in never]: never }
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
      current_role_name: { Args: Record<string, never>; Returns: UserRole }
    }
    Enums: {
      user_role: UserRole
      attendance_mode: AttendanceMode
      attendance_status: AttendanceStatus
      session_status: SessionStatus
      sync_status: SyncStatus
    }
    CompositeTypes: { [_ in never]: never }
  }
}
