'use client'

import { useActionState } from 'react'
import { saveSettings, type SettingsState } from './actions'

const initialState: SettingsState = {}

export function SettingsForm({
  radius,
  expiry,
}: {
  radius: number
  expiry: number
}) {
  const [state, formAction, pending] = useActionState(saveSettings, initialState)

  return (
    <form action={formAction} className="mt-6 max-w-sm space-y-5">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Settings saved.
        </p>
      )}

      <div>
        <label
          htmlFor="attendance_radius_m"
          className="block text-sm font-medium"
        >
          Attendance radius (metres)
        </label>
        <input
          id="attendance_radius_m"
          name="attendance_radius_m"
          type="number"
          min={10}
          max={5000}
          defaultValue={radius}
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
        <p className="mt-1 text-xs text-gray-500">
          How close a student must be to the lecture location.
        </p>
      </div>

      <div>
        <label
          htmlFor="session_expiry_minutes"
          className="block text-sm font-medium"
        >
          Session expiry (minutes)
        </label>
        <input
          id="session_expiry_minutes"
          name="session_expiry_minutes"
          type="number"
          min={1}
          max={240}
          defaultValue={expiry}
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
        <p className="mt-1 text-xs text-gray-500">
          Applied to new sessions when they are created.
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save settings'}
      </button>
    </form>
  )
}
