'use client'

import { useActionState } from 'react'
import { openPeriodAction, type PeriodState } from './actions'

const initialState: PeriodState = {}

export function OpenPeriodForm({ disabled }: { disabled: boolean }) {
  const [state, formAction, pending] = useActionState(
    openPeriodAction,
    initialState,
  )

  return (
    <form
      action={formAction}
      className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
    >
      <div>
        <label htmlFor="name" className="block text-xs font-medium text-gray-500">
          New enrollment period
        </label>
        <input
          id="name"
          name="name"
          type="text"
          placeholder="Semester 1 · 2026/2027"
          disabled={disabled}
          className="mt-1 w-72 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none disabled:bg-gray-100"
        />
      </div>
      <button
        type="submit"
        disabled={pending || disabled}
        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Opening…' : 'Open period'}
      </button>
      {disabled && (
        <p className="w-full text-xs text-gray-500">
          End the current period before opening a new one.
        </p>
      )}
      {state.error && <p className="w-full text-xs text-red-600">{state.error}</p>}
      {state.ok && <p className="w-full text-xs text-emerald-600">{state.ok}</p>}
    </form>
  )
}
