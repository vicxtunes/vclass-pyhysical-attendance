import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { env } from '@/lib/env'
import type { Database } from '@/lib/types'

// Public routes that an unauthenticated visitor is allowed to reach.
const PUBLIC_PATHS = [
  '/login',
  '/auth/callback',
  '/auth/signout',
  '/auth/auth-code-error',
]

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  )
}

// The one URL the app should ever be reached on. Everything absolute (OAuth
// redirect target, QR deep link, post-login/logout redirects) is built from
// this.
const CANONICAL = (() => {
  try {
    const u = new URL(env.appUrl)
    const local =
      u.hostname === 'localhost' ||
      u.hostname === '127.0.0.1' ||
      u.hostname.endsWith('.local')
    return local ? null : u
  } catch {
    return null
  }
})()

// Bouncing a request that arrived on the "wrong" host only makes sense for the
// GitHub Codespaces setup, where a VS Code localhost tunnel and the public
// *.app.github.dev URL both hit the same server. In a normal deployment
// (Vercel, custom domain, preview URLs) the platform owns host routing, so we
// leave it alone. Opt in elsewhere with ENFORCE_CANONICAL_HOST=true.
const ENFORCE_CANONICAL_HOST =
  CANONICAL !== null &&
  (CANONICAL.hostname.endsWith('.app.github.dev') ||
    process.env.ENFORCE_CANONICAL_HOST === 'true')

function wrongHost(request: NextRequest): boolean {
  if (!ENFORCE_CANONICAL_HOST || !CANONICAL) return false
  // Prefer the proxy's forwarded host (set by GitHub Codespaces on public
  // access); fall back to the raw Host header (a direct localhost tunnel).
  const host =
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host') ??
    ''
  return host !== '' && host !== CANONICAL.host
}

// Refreshes the Supabase session (writing rotated auth cookies back onto the
// response) and applies a coarse authentication gate. Fine-grained role checks
// live in the data-access layer, close to the data — see lib/auth/dal.ts.
export async function updateSession(request: NextRequest) {
  // Bounce any GET navigation that arrived on a non-canonical host (e.g. a
  // VS Code localhost tunnel) to the real public URL. One hop, no loop: the
  // redirected request comes back with x-forwarded-host set correctly.
  if (request.method === 'GET' && wrongHost(request) && CANONICAL) {
    const target = new URL(
      request.nextUrl.pathname + request.nextUrl.search,
      CANONICAL.origin,
    )
    return NextResponse.redirect(target, 307)
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient<Database>(
    env.supabaseUrl,
    env.supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value)
          }
          response = NextResponse.next({ request })
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
        },
      },
    },
  )

  // IMPORTANT: getUser() (not getSession()) — it revalidates the token with
  // the Supabase Auth server instead of trusting the cookie contents.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // When redirecting, carry over any refreshed auth cookies that `setAll`
  // wrote onto `response` so the rotated session isn't lost.
  const redirectTo = (path: string, search = '') => {
    const base = CANONICAL?.origin ?? request.nextUrl.origin
    const url = new URL(`${path}${search}`, base)
    const redirect = NextResponse.redirect(url)
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie)
    }
    return redirect
  }

  if (!user && !isPublic(pathname)) {
    // Preserve the intended destination (e.g. a scanned /attend?t=… link) so
    // the student lands there after signing in, not on a generic dashboard.
    const intended = `${pathname}${request.nextUrl.search}`
    const search =
      intended && intended !== '/dashboard'
        ? `?next=${encodeURIComponent(intended)}`
        : ''
    return redirectTo('/login', search)
  }

  if (user && pathname === '/login') {
    return redirectTo('/dashboard')
  }

  return response
}
