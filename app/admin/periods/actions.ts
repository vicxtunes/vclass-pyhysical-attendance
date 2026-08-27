'use server'

import { revalidatePath } from 'next/cache'
import { requireRole } from '@/lib/auth/dal'
import {
  openPeriod,
  endPeriod,
  getOpenPeriod,
  PeriodConflictError,
} from '@/lib/db/enrollment-periods'

export interface PeriodState {
  error?: string
  ok?: string
}

function bust() {
  revalidatePath('/admin/periods')
  revalidatePath('/admin')
  revalidatePath('/student', 'layout')
}

export async function openPeriodAction(
  _prev: PeriodState,
  formData: FormData,
): Promise<PeriodState> {
  const profile = await requireRole('admin')
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 2) return { error: 'Give the period a name.' }

  try {
    await openPeriod(name, profile.id)
  } catch (err) {
    if (err instanceof PeriodConflictError) return { error: err.message }
    return { error: 'Could not open the period. Please try again.' }
  }

  bust()
  return { ok: `"${name}" is now open for module selection.` }
}

export async function endPeriodAction(): Promise<void> {
  await requireRole('admin')
  const period = await getOpenPeriod()
  if (period) await endPeriod(period.id)
  bust()
}
