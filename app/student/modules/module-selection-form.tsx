'use client'

import { useActionState } from 'react'
import { saveModuleSelection, type ModuleSelectionState } from './actions'

type ModuleOption = { id: string; name: string; code: string }

const initialState: ModuleSelectionState = {}

export function ModuleSelectionForm({
  modules,
  selectedIds,
  mustChoose,
}: {
  modules: ModuleOption[]
  selectedIds: string[]
  mustChoose: boolean
}) {
  const [state, formAction, pending] = useActionState(
    saveModuleSelection,
    initialState,
  )
  const selected = new Set(selectedIds)

  return (
    <form action={formAction} className="mt-6 space-y-5">
      {mustChoose && (
        <input type="hidden" name="redirect" value="1" />
      )}

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Your modules for this term have been saved.
        </p>
      )}

      {modules.length === 0 ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          No modules are active this term yet. Check back once an administrator
          has set them up.
        </p>
      ) : (
        <div className="space-y-2">
          {modules.map((m) => (
            <label
              key={m.id}
              className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
            >
              <input
                type="checkbox"
                name="module_ids"
                value={m.id}
                defaultChecked={selected.has(m.id)}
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

      <button
        type="submit"
        disabled={pending || modules.length === 0}
        className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Saving…' : mustChoose ? 'Save & continue' : 'Save modules'}
      </button>
    </form>
  )
}
