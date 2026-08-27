import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Profile, UserRole } from '@/lib/types'

// Thin data-access layer for the `profiles` table. Keep Supabase queries here,
// not inline in components (CLAUDE.md conventions).

export async function getProfileById(id: string): Promise<Profile | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return data
}

/** Admin only (RLS: "profiles: read own or admin"). */
export async function listProfilesByRole(role: UserRole): Promise<Profile[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', role)
    .order('full_name')

  if (error) throw error
  return data ?? []
}

/** Look up several profiles at once (admin session lists). Missing ids are skipped. */
export async function profilesByIds(ids: string[]): Promise<Map<string, Profile>> {
  const map = new Map<string, Profile>()
  if (ids.length === 0) return map

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .in('id', [...new Set(ids)])

  if (error) throw error
  for (const p of data ?? []) map.set(p.id, p)
  return map
}

export interface CreateProfileInput {
  id: string
  google_email: string | null
  provider_user_id: string | null
  full_name: string
  role: Extract<UserRole, 'student' | 'lecturer'>
  vclass_id: string | null
}

export async function createProfile(input: CreateProfileInput): Promise<Profile> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: input.id,
      auth_provider: 'google',
      provider_user_id: input.provider_user_id,
      google_email: input.google_email,
      full_name: input.full_name,
      role: input.role,
      vclass_id: input.vclass_id,
      vclass_id_verified: false,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export interface UpdateProfileInput {
  full_name?: string
  role?: Extract<UserRole, 'student' | 'lecturer'>
  vclass_id?: string | null
}

export async function updateProfile(
  id: string,
  input: UpdateProfileInput,
): Promise<Profile> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .update(input)
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return data
}

/**
 * Whether a profile has everything Phase 1 needs. Students additionally need a
 * VClass ID. Used to decide whether to route a user into onboarding.
 */
export function isProfileComplete(profile: Profile | null): profile is Profile {
  if (!profile) return false
  if (!profile.full_name?.trim()) return false
  if (profile.role === 'student' && !profile.vclass_id) return false
  return true
}
