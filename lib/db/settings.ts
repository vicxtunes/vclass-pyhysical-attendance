import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { SystemSettings } from '@/lib/types'

const DEFAULTS = { attendance_radius_m: 100, session_expiry_minutes: 10 }

// The single system_settings row (id = 1). Seeded by 0002_seed.sql; falls back
// to the spec defaults if the row is somehow missing.
export const getSystemSettings = cache(async (): Promise<SystemSettings> => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('system_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle()

  if (error) throw error
  if (data) return data

  return {
    id: 1,
    ...DEFAULTS,
    updated_at: new Date(0).toISOString(),
    updated_by: null,
  }
})

export interface UpdateSettingsInput {
  attendance_radius_m: number
  session_expiry_minutes: number
}

/** Admin only (RLS: "settings: admin writes"). Upserts the singleton row. */
export async function updateSystemSettings(
  input: UpdateSettingsInput,
  updatedBy: string,
): Promise<SystemSettings> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('system_settings')
    .upsert({
      id: 1,
      attendance_radius_m: input.attendance_radius_m,
      session_expiry_minutes: input.session_expiry_minutes,
      updated_by: updatedBy,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}
