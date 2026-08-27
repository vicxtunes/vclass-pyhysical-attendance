import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { env } from '@/lib/env'

// Sign-out must reliably clear the Supabase auth cookies. The @supabase/ssr
// client only clears them through its `setAll` callback, so we bind that
// directly to the redirect response we return (writing to `cookies()` from a
// Route Handler is not guaranteed to land on a freshly-created NextResponse).
// A trailing sweep deletes any leftover `sb-*` cookie as a backstop.
async function signOut(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/login', env.appUrl), {
    status: 303,
  })

  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  try {
    // `local` scope: just drop this browser's session, no network round-trip
    // to revoke every session (which can fail and leave the user stuck).
    await supabase.auth.signOut({ scope: 'local' })
  } catch {
    // fall through to the manual cookie sweep below
  }

  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith('sb-')) {
      response.cookies.set(cookie.name, '', { maxAge: 0, path: '/' })
    }
  }

  return response
}

export function POST(request: NextRequest) {
  return signOut(request)
}
