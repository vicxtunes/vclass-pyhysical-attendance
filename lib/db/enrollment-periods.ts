import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { EnrollmentPeriod } from '@/lib/types'

// The enrollment period is the term-like window in which students pick their
// modules. Exactly one is open at a time (enforced by a partial unique index).

export const getOpenPeriod = cache(
  async (): Promise<EnrollmentPeriod | null> => {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('enrollment_periods')
      .select('*')
      .eq('status', 'open')
      .maybeSingle()

    if (error) throw error
    return data
  },
)

export async function listPeriods(): Promise<EnrollmentPeriod[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollment_periods')
    .select('*')
    .order('opened_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export class PeriodConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PeriodConflictError'
  }
}

/** Admin only. Fails if a period is already open. */
export async function openPeriod(
  name: string,
  adminId: string,
): Promise<EnrollmentPeriod> {
  const existing = await getOpenPeriod()
  if (existing) {
    throw new PeriodConflictError(
      `"${existing.name}" is still open. End it before opening a new period.`,
    )
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('enrollment_periods')
    .insert({ name: name.trim(), status: 'open', opened_by: adminId })
    .select('*')
    .single()

  if (error) {
    if ((error as { code?: string }).code === '23505') {
      throw new PeriodConflictError('A period is already open.')
    }
    throw error
  }
  return data
}

/** Admin only. Marks the given period ended. */
export async function endPeriod(id: string): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase
    .from('enrollment_periods')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'open')

  if (error) throw error
}
