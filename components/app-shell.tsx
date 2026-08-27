import type { ReactNode } from 'react'
import type { Profile, UserRole } from '@/lib/types'
import { MainNav, type NavItem } from '@/components/main-nav'

const ROLE_LABEL: Record<Profile['role'], string> = {
  student: 'Student',
  lecturer: 'Lecturer',
  admin: 'Admin',
}

export function navForRole(role: UserRole): NavItem[] {
  switch (role) {
    case 'student':
      return [
        { label: 'Dashboard', href: '/student' },
        { label: 'My Modules', href: '/student/modules' },
        { label: 'Scan', href: '/student/scan' },
        { label: 'History', href: '/student/history' },
      ]
    case 'lecturer':
      return [
        { label: 'Dashboard', href: '/lecturer' },
        { label: 'Start attendance', href: '/lecturer/start' },
        { label: 'History', href: '/lecturer/history' },
      ]
    case 'admin':
      return [
        { label: 'Overview', href: '/admin' },
        { label: 'Sessions', href: '/admin/sessions' },
        { label: 'Periods', href: '/admin/periods' },
        { label: 'Modules', href: '/admin/modules' },
        { label: 'Settings', href: '/admin/settings' },
        { label: 'Checks', href: '/admin/reconcile' },
      ]
  }
}

export function AppShell({
  profile,
  children,
}: {
  profile: Profile
  children: ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="font-semibold">Physical Attendance</span>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
              {ROLE_LABEL[profile.role]}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-gray-500 sm:inline">
              {profile.full_name}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-50"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-6">
          <MainNav items={navForRole(profile.role)} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-8">{children}</main>
    </div>
  )
}
