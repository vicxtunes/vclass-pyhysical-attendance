import { test } from 'node:test'
import assert from 'node:assert/strict'
import { haversineMeters, isWithinRadius, isValidLatLng } from './geo.ts'

test('distance between identical points is zero', () => {
  const p = { latitude: 0.3476, longitude: 32.5825 }
  assert.equal(haversineMeters(p, p), 0)
})

test('haversine matches a known short distance (~111m per 0.001° latitude)', () => {
  const a = { latitude: 0.347600, longitude: 32.582500 }
  const b = { latitude: 0.348600, longitude: 32.582500 }
  const d = haversineMeters(a, b)
  assert.ok(d > 108 && d < 114, `expected ~111m, got ${d}`)
})

test('isWithinRadius respects the boundary', () => {
  const lecture = { latitude: 0.347600, longitude: 32.582500 }
  const near = { latitude: 0.348000, longitude: 32.582500 } // ~44m
  const far = { latitude: 0.350000, longitude: 32.582500 } // ~267m
  assert.equal(isWithinRadius(near, lecture, 100), true)
  assert.equal(isWithinRadius(far, lecture, 100), false)
})

test('isValidLatLng rejects out-of-range and non-finite values', () => {
  assert.equal(isValidLatLng({ latitude: 0, longitude: 0 }), true)
  assert.equal(isValidLatLng({ latitude: 91, longitude: 0 }), false)
  assert.equal(isValidLatLng({ latitude: 0, longitude: 200 }), false)
  assert.equal(isValidLatLng({ latitude: NaN, longitude: 0 }), false)
  assert.equal(isValidLatLng({ latitude: 0 }), false)
})
