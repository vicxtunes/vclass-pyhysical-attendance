import { redirect } from 'next/navigation'
import { requireUser, getCurrentProfile, dashboardPathForRole } from '@/lib/auth/dal'
import { isProfileComplete } from '@/lib/db/profiles'

// Central post-login router. Sends the user to onboarding if their profile is
// missing/incomplete, otherwise to their role's dashboard.
export default async function DashboardRouter() {
  await requireUser()
  const profile = await getCurrentProfile()

  if (!isProfileComplete(profile)) redirect('/onboarding')

  redirect(dashboardPathForRole(profile.role))
}
