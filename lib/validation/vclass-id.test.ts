// Run with: npm test  (Node's built-in test runner, native TS type-stripping)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeVclassId,
  validateVclassId,
  isValidVclassId,
  VCLASS_ID_EXAMPLE,
} from './vclass-id.ts'

test('accepts the canonical example', () => {
  assert.equal(isValidVclassId(VCLASS_ID_EXAMPLE), true)
})

test('normalizes case and whitespace', () => {
  assert.equal(normalizeVclassId('  vu-bcs-2607-3968 '), 'VU-BCS-2607-3968')
  const r = validateVclassId(' vu-bcs-2607-3968 ')
  assert.equal(r.valid, true)
  assert.equal(r.normalized, 'VU-BCS-2607-3968')
})

test('rejects empty / missing input', () => {
  for (const v of ['', '   ', null, undefined]) {
    const r = validateVclassId(v as string)
    assert.equal(r.valid, false)
    assert.match(r.error!, /required/i)
  }
})

test('rejects malformed IDs', () => {
  const bad = [
    'VU-BC-2607-3968', // 2-letter faculty
    'VU-BCSS-2607-3968', // 4-letter faculty
    'VU-BCS-260-3968', // 3-digit cohort
    'VU-BCS-2607-396', // 3-digit sequence
    'VU-BCS-2607-39688', // 5-digit sequence
    'VU-B1S-2607-3968', // digit in faculty
    'XX-BCS-2607-3968', // wrong prefix
    'VU-BCS-2607_3968', // wrong separator
    'VU-BCS-2607-3968-1', // trailing segment
    'VUBCS26073968', // no separators
  ]
  for (const v of bad) {
    assert.equal(isValidVclassId(v), false, `expected invalid: ${v}`)
  }
})

test('error message points at the expected format', () => {
  const r = validateVclassId('nope')
  assert.equal(r.valid, false)
  assert.ok(r.error!.includes(VCLASS_ID_EXAMPLE))
})
