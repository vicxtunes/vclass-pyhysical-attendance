// VClass Student ID format & validation.
//
// Spec ("VClass ID Format & Validation"): the university's VClass Student ID
// looks like `VU-BCS-2607-3968`, structured as
//   university prefix – program/faculty code – cohort/year code – sequence number
//
// The spec notes the 3-letter faculty segment and 4-digit cohort segment are
// assumptions to confirm with university records. Keep the pattern in this one
// place so it's a single edit if the real format has variants.

export const VCLASS_ID_PATTERN = /^VU-[A-Z]{3}-\d{4}-\d{4}$/

export const VCLASS_ID_EXAMPLE = 'VU-BCS-2607-3968'

/**
 * Canonicalise user input before validating or storing: trim surrounding
 * whitespace and upper-case (students often type `vu-bcs-...`).
 */
export function normalizeVclassId(input: string): string {
  return input.trim().toUpperCase()
}

export interface VclassIdValidation {
  valid: boolean
  /** The normalized value, present whether or not it is valid. */
  normalized: string
  /** Human-readable reason, only when `valid` is false. */
  error?: string
}

export function validateVclassId(input: string | null | undefined): VclassIdValidation {
  const normalized = normalizeVclassId(input ?? '')

  if (normalized === '') {
    return { valid: false, normalized, error: 'VClass ID is required.' }
  }

  if (!VCLASS_ID_PATTERN.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: `VClass ID must look like ${VCLASS_ID_EXAMPLE}.`,
    }
  }

  return { valid: true, normalized }
}

export function isValidVclassId(input: string | null | undefined): boolean {
  return validateVclassId(input).valid
}
