'use client'

import { useActionState, useState } from 'react'
import { submitAttendance, type SubmitState } from './actions'

type GeoState =
  | { status: 'idle' }
  | { status: 'locating' }
  | {
      status: 'ready'
      latitude: number
      longitude: number
      accuracy: number
      device: string
    }
  | { status: 'denied' }
  | { status: 'error'; message: string }

const initialState: SubmitState = { status: 'idle' }

export function AttendForm({
  token,
  moduleName,
  moduleCode,
  room,
}: {
  token: string
  moduleName: string
  moduleCode: string
  room: string
}) {
  const [state, formAction, pending] = useActionState(
    submitAttendance,
    initialState,
  )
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
      (pos) =>
        setGeo({
          status: 'ready',
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          device: navigator.userAgent ?? '',
        }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGeo({ status: 'denied' })
        } else {
          setGeo({
            status: 'error',
            message:
              err.code === err.POSITION_UNAVAILABLE
                ? 'Your location is currently unavailable. Try again in a moment.'
                : 'Timed out getting your location. Try again.',
          })
        }
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 0 },
    )
  }

  if (state.status === 'success') {
    return (
      <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center">
        <p className="text-2xl">✓</p>
        <h2 className="mt-2 text-lg font-semibold text-emerald-900">
          Attendance submitted successfully.
        </h2>
        <p className="mt-1 text-sm text-emerald-800">
          Waiting for lecturer confirmation — {state.moduleName}, Room{' '}
          {state.room}.
        </p>
        <a
          href="/student"
          className="mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
        >
          Go to dashboard
        </a>
      </div>
    )
  }

  const ready = geo.status === 'ready'

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 text-center">
        <h1 className="text-lg font-semibold">{moduleName}</h1>
        <p className="text-sm text-gray-500">
          {moduleCode && <span className="font-mono">{moduleCode}</span>} · Room{' '}
          {room}
        </p>
      </div>

      {state.status === 'error' && (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          <p>{state.message}</p>
          {state.kind === 'radius' &&
            state.distance != null &&
            state.radius != null && (
              <p className="mt-1 text-xs text-red-600">
                You are about {state.distance} m away; the allowed radius is{' '}
                {state.radius} m.
              </p>
            )}
        </div>
      )}

      <input type="hidden" name="token" value={token} />
      <input
        type="hidden"
        name="location_denied"
        value={geo.status === 'denied' ? '1' : '0'}
      />
      {geo.status === 'ready' && (
        <>
          <input type="hidden" name="latitude" value={geo.latitude} />
          <input type="hidden" name="longitude" value={geo.longitude} />
          <input type="hidden" name="device" value={geo.device} />
        </>
      )}

      <div>
        <span className="block text-sm font-medium">Confirm your location</span>
        <p className="mt-1 text-xs text-gray-500">
          We check that you are within the allowed radius of the lecture room.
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
              : 'Share my location'}
        </button>

        {ready && (
          <p className="mt-2 text-xs text-emerald-700">
            Location captured (±{Math.round(geo.accuracy)} m).
          </p>
        )}
        {geo.status === 'denied' && (
          <p className="mt-2 text-xs text-red-600">
            Location access is required to submit physical attendance. Please
            enable location permissions and try again.
          </p>
        )}
        {geo.status === 'error' && (
          <p className="mt-2 text-xs text-red-600">{geo.message}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={!ready || pending}
        className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? 'Submitting…' : 'Submit attendance'}
      </button>
    </form>
  )
}
