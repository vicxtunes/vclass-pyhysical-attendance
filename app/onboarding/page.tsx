import { redirect } from 'next/navigation'
import { requireUser, getCurrentProfile, dashboardPathForRole } from '@/lib/auth/dal'
import { isProfileComplete } from '@/lib/db/profiles'
import { listAllModules } from '@/lib/db/modules'
import { getLecturerModuleIds } from '@/lib/db/module-lecturers'
import { OnboardingForm } from './onboarding-form'

export default async function OnboardingPage() {
  const user = await requireUser()
  const profile = await getCurrentProfile()

  const metaName = user.user_metadata ?? {}
  const defaultName =
    profile?.full_name?.trim() ||
    (typeof metaName.full_name === 'string' ? metaName.full_name : '') ||
    (typeof metaName.name === 'string' ? metaName.name : '')
  const defaultRole: 'student' | 'lecturer' =
    profile?.role === 'lecturer' ? 'lecturer' : 'student'
  const defaultVclassId = profile?.vclass_id ?? ''
  const isExistingLecturer = profile?.role === 'lecturer'

  const [modules, assignedModuleIds] = await Promise.all([
    listAllModules(),
    isExistingLecturer ? getLecturerModuleIds(user.id) : Promise.resolve<string[]>([]),
  ])

  // Admins are provisioned manually; they never go through onboarding.
  if (profile && isProfileComplete(profile)) {
    redirect(dashboardPathForRole(profile.role))
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Complete your profile</h1>
        <p className="mt-2 text-sm text-gray-500">
          Signed in as{' '}
          <span className="font-medium text-gray-700">{user.email}</span>. We
          need a few more details before you can continue.
        </p>

        <OnboardingForm
          defaultName={defaultName}
          defaultRole={defaultRole}
          defaultVclassId={defaultVclassId}
          modules={modules.map((m) => ({ id: m.id, name: m.name, code: m.code }))}
          defaultModuleIds={assignedModuleIds}
        />
      </div>
    </main>
  )
}
