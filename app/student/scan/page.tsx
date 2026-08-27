import { requireEnrolledStudent } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { Scanner } from './scanner'

export default async function ScanPage() {
  const profile = await requireEnrolledStudent()

  return (
    <AppShell profile={profile}>
      <h1 className="text-lg font-semibold">Physical Attendance</h1>
      <p className="mt-1 text-sm text-gray-500">
        Point your camera at the QR code on the lecturer’s screen. You can also
        just open the code with your phone’s camera app.
      </p>
      <div className="mt-6">
        <Scanner />
      </div>
    </AppShell>
  )
}
