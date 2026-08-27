import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireRole } from '@/lib/auth/dal'
import { AppShell } from '@/components/app-shell'
import { getModuleById } from '@/lib/db/modules'
import { listEnrollmentsForModule } from '@/lib/db/enrollments'
import { listLecturerIdsForModule } from '@/lib/db/module-lecturers'
import { listProfilesByRole } from '@/lib/db/profiles'
import { getOpenPeriod } from '@/lib/db/enrollment-periods'
import { EditModuleForm } from '../edit-module-form'
import {
  enrollAction,
  unenrollAction,
  assignLecturerAction,
  unassignLecturerAction,
} from '../actions'

export default async function AdminModuleDetailPage({
  params,
}: PageProps<'/admin/modules/[id]'>) {
  const { id } = await params
  const profile = await requireRole('admin')

  const moduleRow = await getModuleById(id)
  if (!moduleRow) notFound()

  const [enrollments, lecturerIds, students, lecturers, period] =
    await Promise.all([
      listEnrollmentsForModule(id),
      listLecturerIdsForModule(id),
      listProfilesByRole('student'),
      listProfilesByRole('lecturer'),
      getOpenPeriod(),
    ])

  const enrolledIds = new Set(enrollments.map((e) => e.student_id))
  const enrolled = students.filter((s) => enrolledIds.has(s.id))
  const availableStudents = students.filter((s) => !enrolledIds.has(s.id))

  const assignedIds = new Set(lecturerIds)
  const assignedLecturers = lecturers.filter((l) => assignedIds.has(l.id))
  const availableLecturers = lecturers.filter((l) => !assignedIds.has(l.id))

  return (
    <AppShell profile={profile}>
      <Link
        href="/admin/modules"
        className="text-sm text-gray-500 hover:text-gray-900"
      >
        ← Modules
      </Link>
      <h1 className="mt-2 text-lg font-semibold">{moduleRow.name}</h1>
      <p className="font-mono text-xs text-gray-400">
        {moduleRow.code} · {moduleRow.is_active ? 'active' : 'inactive'}
      </p>

      <h2 className="mt-6 text-sm font-semibold text-gray-700">Module details</h2>
      <EditModuleForm
        moduleId={moduleRow.id}
        name={moduleRow.name}
        code={moduleRow.code}
      />

      {/* ---- Lecturers -------------------------------------------------- */}
      <h2 className="mt-8 text-sm font-semibold text-gray-700">
        Lecturers ({assignedLecturers.length})
      </h2>
      <form
        action={assignLecturerAction}
        className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
      >
        <input type="hidden" name="module_id" value={moduleRow.id} />
        <select
          name="lecturer_id"
          className="w-72 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        >
          {availableLecturers.length === 0 ? (
            <option value="">No unassigned lecturers</option>
          ) : (
            availableLecturers.map((l) => (
              <option key={l.id} value={l.id}>
                {l.full_name} — {l.google_email}
              </option>
            ))
          )}
        </select>
        <button
          type="submit"
          disabled={availableLecturers.length === 0}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
        >
          Assign
        </button>
      </form>
      {assignedLecturers.length > 0 && (
        <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {assignedLecturers.map((l) => (
            <li
              key={l.id}
              className="flex items-center justify-between px-4 py-3 text-sm"
            >
              <span className="text-gray-900">{l.full_name}</span>
              <form action={unassignLecturerAction}>
                <input type="hidden" name="module_id" value={moduleRow.id} />
                <input type="hidden" name="lecturer_id" value={l.id} />
                <button
                  type="submit"
                  className="rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {/* ---- Enrollments (open period) -------------------------------- */}
      <h2 className="mt-8 text-sm font-semibold text-gray-700">
        Enrolled students {period ? `— ${period.name}` : ''} ({enrolled.length})
      </h2>
      {!period ? (
        <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          No enrollment period is open. Open one under{' '}
          <Link href="/admin/periods" className="underline">
            Periods
          </Link>{' '}
          to manage enrollments.
        </p>
      ) : (
        <>
          <form
            action={enrollAction}
            className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
          >
            <input type="hidden" name="module_id" value={moduleRow.id} />
            <select
              name="student_id"
              className="w-72 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
            >
              {availableStudents.length === 0 ? (
                <option value="">No unenrolled students</option>
              ) : (
                availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} — {s.vclass_id}
                  </option>
                ))
              )}
            </select>
            <button
              type="submit"
              disabled={availableStudents.length === 0}
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
            >
              Enroll
            </button>
          </form>
          {enrolled.length > 0 && (
            <ul className="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {enrolled.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <p className="text-gray-900">{s.full_name}</p>
                    <p className="font-mono text-xs text-gray-400">
                      {s.vclass_id}
                    </p>
                  </div>
                  <form action={unenrollAction}>
                    <input type="hidden" name="module_id" value={moduleRow.id} />
                    <input type="hidden" name="student_id" value={s.id} />
                    <button
                      type="submit"
                      className="rounded-md border border-gray-300 px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
                    >
                      Remove
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </AppShell>
  )
}
