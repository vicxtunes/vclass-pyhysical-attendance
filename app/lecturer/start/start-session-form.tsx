'use client'

import { useActionState, useState } from 'react'
import { startSession, type StartSessionState } from './actions'

type ModuleOption = { id: string; name: string; code: string }

type GeoState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'ready'; latitude: number; longitude: number; accuracy: number }
  | { status: 'error'; message: string }

const initialState: StartSessionState = {}

export function StartSessionForm({
  modules,
  expiryMinutes,
}: {
  modules: ModuleOption[]
  expiryMinutes: number
}) {
  const [state, formAction, pending] = useActionState(startSession, initialState)
  const [geo, setGeo] = useState<GeoState>({ status: 'idle' })

  function captureLocation() {
    if (!('geolocation' in navigator)) {
      setGeo({
        status: 'error',
        message: 'This browser does not support geolocation.',
      })
      return
    }
    setGeo({ status: 'locating' })
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeo({
          status: 'ready',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        })
      },
      (err) => {
        const message =
          err.code === err.PERMISSION_DENIED
            ? 'Location permission was denied. Enable it for this site and try again.'
            : err.code === err.POSITION_UNAVAILABLE
              ? 'Your location is currently unavailable. Try again in a moment.'
              : 'Timed out getting your location. Try again.'
        setGeo({ status: 'error', message })
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    )
  }

  const ready = geo.status === 'ready'

  return (
    <form action={formAction} className="mt-6 space-y-6">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div>
        <label htmlFor="module_id" className="block text-sm font-medium">
          Module
        </label>
        <select
          id="module_id"
          name="module_id"
          defaultValue={modules[0]?.id}
          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        >
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.code})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="room" className="block text-sm font-medium">
          Lecture room
        </label>
        <input
          id="room"
          name="room"
          type="text"
          placeholder="Main Campus – Room 204"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none"
        />
      </div>

      <div>
        <span className="block text-sm font-medium">Your location</span>
        <p className="mt-1 text-xs text-gray-500">
          Captured once, when you start the session. Students must be within the
          configured radius of this point.
        </p>

        <button
          type="button"
          onClick={captureLocation}
          disabled={geo.status === 'locating'}
          className="mt-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
        >
          {geo.status === 'locating'
            ? 'Getting location…'
            : ready
              ? 'Update location'
              : 'Use my current location'}
        </button>

        {ready && (
          <p className="mt-2 text-xs text-emerald-700">
            Captured: {geo.latitude.toFixed(5)}, {geo.longitude.toFixed(5)}{' '}
            (±{Math.round(geo.accuracy)} m)
          </p>
        )}
        {geo.status === 'error' && (
          <p className="mt-2 text-xs text-red-600">{geo.message}</p>
        )}

        {ready && (
          <>
            <input type="hidden" name="latitude" value={geo.latitude} />
            <input type="hidden" name="longitude" value={geo.longitude} />
          </>
        )}
      </div>

      <button
        type="submit"
        disabled={!ready || pending}
        className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {pending
          ? 'Starting…'
          : `Start Physical Attendance (${expiryMinutes} min)`}
      </button>
    </form>
  )
}
