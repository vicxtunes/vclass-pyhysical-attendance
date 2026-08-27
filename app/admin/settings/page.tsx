import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { getSystemSettings } from '@/lib/db/settings'
import { SettingsForm } from './settings-form'

export default async function AdminSettingsPage() {
  const profile = await requireRole('admin')
  const settings = await getSystemSettings()

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">System Settings</h1>
      <p className="mt-1 text-sm text-gray-500">
        These values are read from <code>system_settings</code> rather than
        hardcoded. Last updated{' '}
        {new Date(settings.updated_at).toLocaleString([], {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}
        .
      </p>

      <SettingsForm
        radius={settings.attendance_radius_m}
        expiry={settings.session_expiry_minutes}
      />
    </AppShell>
  )
}
