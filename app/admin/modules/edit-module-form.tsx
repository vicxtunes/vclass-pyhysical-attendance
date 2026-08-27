'use client'

import { useActionState } from 'react'
import { updateModuleAction, type ModuleFormState } from './actions'

const initialState: ModuleFormState = {}

export function EditModuleForm({
  moduleId,
  name,
  code,
}: {
  moduleId: string
  name: string
  code: string
}) {
  const [state, formAction, pending] = useActionState(
    updateModuleAction,
    initialState,
  )

  return (
    <form
      action={formAction}
      className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-4"
    >
      <input type="hidden" name="module_id" value={moduleId} />
      <div>
        <label htmlFor="name" className="block text-xs font-medium text-gray-500">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={name}
          className="mt-1 w-64 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="code" className="block text-xs font-medium text-gray-500">
          Code
        </label>
        <input
          id="code"
          name="code"
          type="text"
          defaultValue={code}
          className="mt-1 w-36 rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm focus:border-gray-900 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Saving…' : 'Save'}
      </button>
      {state.error && <p className="w-full text-xs text-red-600">{state.error}</p>}
      {state.ok && <p className="w-full text-xs text-emerald-600">Saved.</p>}
    </form>
  )
}
