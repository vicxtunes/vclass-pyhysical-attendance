import 'server-only'
import { listModulesForStudent, listModulesForLecturer } from '@/lib/db/modules'
import { listModuleIdsForStudent, countEnrollmentsByModule } from '@/lib/db/enrollments'
import {
  listRecordsForStudent,
  listRecordsForLecturer,
  tallyByModule,
  emptyCounts,
  type StatusCounts,
} from '@/lib/db/attendance'
import {
  listSessionsForModules,
  listSessionsForLecturer,
  listLiveSessionsForModules,
  type SessionWithModule,
} from '@/lib/db/sessions'
import type { AttendanceRecord, Module } from '@/lib/types'

// Cross-table read models for the Phase 5 dashboards. Kept out of the page
// components (CLAUDE.md: thin data-access layer).

export interface StudentModuleAttendance {
  module: Module
  totalSessions: number
  attended: number // sessions with an approved record
  percentage: number
}

export interface StudentDashboard {
  modules: Module[]
  perModule: StudentModuleAttendance[]
  overall: { totalSessions: number; attended: number; percentage: number }
  liveSessions: SessionWithModule[]
  recentRecords: AttendanceRecord[]
}

function pct(attended: number, total: number): number {
  return total === 0 ? 0 : Math.round((attended / total) * 100)
}

export async function getStudentDashboard(
  studentId: string,
): Promise<StudentDashboard> {
  const [modules, moduleIds, records] = await Promise.all([
    listModulesForStudent(studentId),
    listModuleIdsForStudent(studentId),
    listRecordsForStudent(studentId),
  ])

  const [sessions, liveSessions] = await Promise.all([
    listSessionsForModules(moduleIds),
    listLiveSessionsForModules(moduleIds),
  ])

  const approvedSessionIds = new Set(
    records.filter((r) => r.status === 'approved').map((r) => r.session_id),
  )

  const perModule: StudentModuleAttendance[] = modules.map((module) => {
    const moduleSessions = sessions.filter((s) => s.module_id === module.id)
    const attended = moduleSessions.filter((s) =>
      approvedSessionIds.has(s.id),
    ).length
    return {
      module,
      totalSessions: moduleSessions.length,
      attended,
      percentage: pct(attended, moduleSessions.length),
    }
  })

  const totalSessions = sessions.length
  const attended = sessions.filter((s) => approvedSessionIds.has(s.id)).length

  return {
    modules,
    perModule,
    overall: { totalSessions, attended, percentage: pct(attended, totalSessions) },
    liveSessions,
    recentRecords: records.slice(0, 5),
  }
}

export interface LecturerModuleSummary {
  module: Module
  enrolled: number
  sessions: number
  counts: StatusCounts
}

export interface LecturerDashboard {
  modules: Module[]
  perModule: LecturerModuleSummary[]
  recentSessions: SessionWithModule[]
}

export async function getLecturerDashboard(
  lecturerId: string,
): Promise<LecturerDashboard> {
  const [modules, records, sessions] = await Promise.all([
    listModulesForLecturer(lecturerId),
    listRecordsForLecturer(lecturerId),
    listSessionsForLecturer(lecturerId),
  ])

  const moduleIds = modules.map((m) => m.id)
  const enrolledByModule = await countEnrollmentsByModule(moduleIds)
  const countsByModule = tallyByModule(records)

  const sessionsByModule = new Map<string, number>()
  for (const s of sessions) {
    sessionsByModule.set(s.module_id, (sessionsByModule.get(s.module_id) ?? 0) + 1)
  }

  const perModule: LecturerModuleSummary[] = modules.map((module) => ({
    module,
    enrolled: enrolledByModule.get(module.id) ?? 0,
    sessions: sessionsByModule.get(module.id) ?? 0,
    counts: countsByModule.get(module.id) ?? emptyCounts(),
  }))

  return { modules, perModule, recentSessions: sessions.slice(0, 8) }
}
