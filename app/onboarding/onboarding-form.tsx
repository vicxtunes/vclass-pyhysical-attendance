'use client'

import { useActionState, useState } from 'react'
import { completeOnboarding, type OnboardingState } from './actions'
import { VCLASS_ID_EXAMPLE } from '@/lib/validation/vclass-id'

const initialState: OnboardingState = {}

type ModuleOption = { id: string; name: string; code: string }

export function OnboardingForm({
  defaultName,
  defaultRole,
  defaultVclassId,
  modules,
  defaultModuleIds,
}: {
  defaultName: string
  defaultRole: 'student' | 'lecturer'
  defaultVclassId: string
  modules: ModuleOption[]
  defaultModuleIds: string[]
}) {
  const [state, formAction, pending] = useActionState(
    completeOnboarding,
    initialState,
  )
  const [role, setRole] = useState<'student' | 'lecturer'>(defaultRole)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="full_name" className="block text-sm font-medium">
          Full name
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          defaultValue={defaultName}
          autoComplete="name"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
        <FieldError message={state.fieldErrors?.full_name} />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">I am a…</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['student', 'lecturer'] as const).map((r) => (
            <label
              key={r}
              className={`cursor-pointer rounded-lg border px-3 py-2 text-center text-sm capitalize ${
                role === r
                  ? 'border-gray-900 bg-gray-900 text-white'
                  : 'border-gray-300 text-gray-700'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
                className="sr-only"
              />
              {r}
            </label>
          ))}
        </div>
        <FieldError message={state.fieldErrors?.role} />
      </fieldset>

      {role === 'student' && (
        <div>
          <label htmlFor="vclass_id" className="block text-sm font-medium">
            VClass Student ID
          </label>
          <input
            id="vclass_id"
            name="vclass_id"
            type="text"
            defaultValue={defaultVclassId}
            placeholder={VCLASS_ID_EXAMPLE}
            autoCapitalize="characters"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm uppercase focus:border-gray-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-gray-500">
            Format: {VCLASS_ID_EXAMPLE}
          </p>
          <FieldError message={state.fieldErrors?.vclass_id} />
        </div>
      )}

      {role === 'lecturer' && (
        <fieldset>
          <legend className="text-sm font-medium">Modules you teach</legend>
          <p className="mt-1 text-xs text-gray-500">
            You can start attendance sessions for these. An admin can adjust
            them later.
          </p>
          {modules.length === 0 ? (
            <p className="mt-2 text-xs text-red-600">
              No modules exist yet — an admin needs to create them.
            </p>
          ) : (
            <div className="mt-2 space-y-1">
              {modules.map((m) => (
                <label
                  key={m.id}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm"
                >
                  <input
                    type="checkbox"
                    name="module_ids"
                    value={m.id}
                    defaultChecked={defaultModuleIds.includes(m.id)}
                    className="h-4 w-4"
                  />
                  <span className="text-gray-900">{m.name}</span>
                  <span className="ml-auto font-mono text-xs text-gray-400">
                    {m.code}
                  </span>
                </label>
              ))}
            </div>
          )}
          <FieldError message={state.fieldErrors?.module_ids} />
        </fieldset>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Continue'}
      </button>
    </form>
  )
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-red-600">{message}</p>
}
