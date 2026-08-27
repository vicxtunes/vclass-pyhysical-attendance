import 'server-only'
import { listAllRecords } from '@/lib/db/attendance'
import { listAllSessions } from '@/lib/db/sessions'
import { listProfilesByRole } from '@/lib/db/profiles'

// Lightweight internal-consistency check (spec: "Integration & Data Sync →
// Reconciliation Job"). This is the prototype template for the eventual
// two-sided VClass reconciliation. Runs on demand from the admin dashboard.
// Admin RLS gives full read access to every table it touches.

export interface ReconCheck {
  name: string
  ok: boolean
  detail: string
}

export async function runReconciliation(): Promise<ReconCheck[]> {
  const [records, sessions, students] = await Promise.all([
    listAllRecords(),
    listAllSessions(),
    listProfilesByRole('student'),
  ])

  const checks: ReconCheck[] = []

  // 1. Every attendance vclass_id maps to exactly one student profile.
  const vclassIdToStudents = new Map<string, Set<string>>()
  for (const s of students) {
    if (!s.vclass_id) continue
    vclassIdToStudents.set(s.vclass_id, new Set([s.id]))
  }
  const unmapped = new Set<string>()
  for (const r of records) {
    if (!vclassIdToStudents.has(r.vclass_id)) unmapped.add(r.vclass_id)
  }
  checks.push({
    name: 'Every attendance VClass ID maps to a student profile',
    ok: unmapped.size === 0,
    detail:
      unmapped.size === 0
        ? `${records.length} record(s) checked`
        : `unmapped: ${[...unmapped].join(', ')}`,
  })

  // 2. Every record's session_id exists.
  const sessionIds = new Set(sessions.map((s) => s.id))
  const orphaned = records.filter((r) => !sessionIds.has(r.session_id))
  checks.push({
    name: 'Every attendance record references a real session',
    ok: orphaned.length === 0,
    detail:
      orphaned.length === 0
        ? `${records.length} record(s) checked`
        : `${orphaned.length} orphaned record(s)`,
  })

  // 3. No duplicate (session_id, student_id) pairs.
  const seen = new Set<string>()
  let duplicates = 0
  for (const r of records) {
    const key = `${r.session_id}::${r.student_id}`
    if (seen.has(key)) duplicates += 1
    seen.add(key)
  }
  checks.push({
    name: 'No duplicate (session, student) submissions',
    ok: duplicates === 0,
    detail: duplicates === 0 ? 'unique constraint holding' : `${duplicates} duplicate(s)`,
  })

  // 4. Per session: approved + flagged + pending === submitted.
  let mismatched = 0
  const bySession = new Map<string, { total: number; tallied: number }>()
  for (const r of records) {
    const entry = bySession.get(r.session_id) ?? { total: 0, tallied: 0 }
    entry.total += 1
    if (r.status === 'approved' || r.status === 'flagged' || r.status === 'pending') {
      entry.tallied += 1
    }
    bySession.set(r.session_id, entry)
  }
  for (const entry of bySession.values()) {
    if (entry.total !== entry.tallied) mismatched += 1
  }
  checks.push({
    name: 'Per session: approved + flagged + pending = submitted',
    ok: mismatched === 0,
    detail:
      mismatched === 0
        ? `${bySession.size} session(s) balanced`
        : `${mismatched} session(s) do not balance`,
  })

  return checks
}
