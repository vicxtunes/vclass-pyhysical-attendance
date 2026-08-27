import { redirect } from 'next/navigation'
import Link from 'next/link'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { listModulesForLecturer } from '@/lib/db/modules'
import { getActiveSessionForLecturer } from '@/lib/db/sessions'
import { getSystemSettings } from '@/lib/db/settings'
import { StartSessionForm } from './start-session-form'

export default async function StartSessionPage() {
  const profile = await requireRole('lecturer')

  const active = await getActiveSessionForLecturer(profile.id)
  if (active) redirect(`/lecturer/session/${active.id}`)

  const [modules, settings] = await Promise.all([
    listModulesForLecturer(profile.id),
    getSystemSettings(),
  ])

  return (
    <AppShell profile={profile}>
      <Link href="/lecturer" className="text-sm text-gray-500 hover:text-gray-900">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-lg font-semibold">Start Physical Attendance</h1>

      {modules.length === 0 ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You are not assigned to any modules yet, so there is nothing to start a
          session for.
        </p>
      ) : (
        <StartSessionForm
          modules={modules.map((m) => ({ id: m.id, name: m.name, code: m.code }))}
          expiryMinutes={settings.session_expiry_minutes}
        />
      )}
    </AppShell>
  )
}
