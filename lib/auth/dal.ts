import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { getProfileById, isProfileComplete } from '@/lib/db/profiles'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import { countStudentEnrollmentsInOpenPeriod } from '@/lib/db/enrollments'
import type { Profile, UserRole } from '@/lib/types'

// Data Access Layer: the single place that turns "there is a request" into
// "here is the authenticated user / their profile / their role". Server-side
// checks live here, close to the data — the proxy only does a coarse gate.
//
// `cache()` memoizes each function for the duration of one render pass so
// repeated calls across nested Server Components don't re-hit Supabase.

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

export const requireUser = cache(async (): Promise<User> => {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return user
})

export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  const user = await getCurrentUser()
  if (!user) return null
  return getProfileById(user.id)
})

/**
 * Guarantees an authenticated user with a complete profile. Redirects to
 * /login if unauthenticated, or /onboarding if the profile is missing or
 * incomplete. Use this at the top of every authenticated page.
 */
export const requireProfile = cache(async (): Promise<Profile> => {
  await requireUser()
  const profile = await getCurrentProfile()
  if (!isProfileComplete(profile)) redirect('/onboarding')
  return profile
})

export async function requireRole(...roles: UserRole[]): Promise<Profile> {
  const profile = await requireProfile()
  if (!roles.includes(profile.role)) {
    redirect(dashboardPathForRole(profile.role))
  }
  return profile
}

/**
 * A student who has not yet picked any module for the currently-open
 * enrollment period is sent to /student/modules and cannot use the rest of the
 * student app until they choose. No open period → no gate (nothing to pick).
 * Use on every student page EXCEPT /student/modules itself.
 */
export const requireEnrolledStudent = cache(async (): Promise<Profile> => {
  const profile = await requireRole('student')

  const period = await getOpenPeriod()
  if (!period) return profile

  const count = await countStudentEnrollmentsInOpenPeriod(profile.id)
  if (count === 0) redirect('/student/modules')
  return profile
})

export function dashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'student':
      return '/student'
    case 'lecturer':
      return '/lecturer'
    case 'admin':
      return '/admin'
  }
}
