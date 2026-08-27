import 'server-only'
import { SignJWT, jwtVerify, errors as joseErrors } from 'jose'
import { attendanceTokenSecret } from '@/lib/env'

// The QR code shown to students does NOT contain a raw session id (spec:
// "QR Code" + "Security Requirements §3"). It carries this signed, short-lived
// token. The signature makes it tamper-proof (a student can't change the
// session id or the expiry) and the `exp` claim is checked cryptographically
// on every scan — a screenshot shared later fails verification before any DB
// lookup. It is one layer; the scan endpoint still re-checks live session
// status and the student's location.

const ISSUER = 'vclass-attendance'
const AUDIENCE = 'attendance-scan'

function key() {
  return new TextEncoder().encode(attendanceTokenSecret())
}

export interface SessionTokenClaims {
  sessionId: string
}

/**
 * Sign a token for an attendance session. `expiresAt` should be the session's
 * own `expires_at` so the token and the session die together.
 */
export async function signSessionToken(
  sessionId: string,
  expiresAt: Date,
): Promise<string> {
  // No setIssuedAt(): the token is deterministic for a given (session, expiry)
  // so the lecturer's QR image stays byte-stable across page re-renders /
  // auto-refreshes instead of flickering every few seconds.
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(key())
}

export type VerifyResult =
  | { ok: true; claims: SessionTokenClaims }
  | { ok: false; reason: 'expired' | 'invalid' }

/**
 * Verify a scanned token. Returns `expired` distinctly so the UI can show the
 * spec's "This attendance session has expired" message rather than a generic
 * error.
 */
export async function verifySessionToken(token: string): Promise<VerifyResult> {
  try {
    const { payload } = await jwtVerify(token, key(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    })
    const sid = payload.sid
    if (typeof sid !== 'string' || sid.length === 0) {
      return { ok: false, reason: 'invalid' }
    }
    return { ok: true, claims: { sessionId: sid } }
  } catch (err) {
    if (err instanceof joseErrors.JWTExpired) {
      return { ok: false, reason: 'expired' }
    }
    return { ok: false, reason: 'invalid' }
  }
}
