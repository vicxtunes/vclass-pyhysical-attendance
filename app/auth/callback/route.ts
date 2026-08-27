import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { env } from '@/lib/env'

// OAuth redirect target. Supabase sends the user back here with `?code=...`;
// we exchange it for a session (cookies written via the server client) and
// then hand off to /dashboard, which routes by profile state and role.
//
// All redirects are built from env.appUrl (the canonical public URL) so the
// user never lands on a localhost tunnel address.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const oauthError =
    searchParams.get('error_description') ?? searchParams.get('error')

  const next = safeNext(searchParams.get('next'))
  const to = (path: string) => NextResponse.redirect(new URL(path, env.appUrl))

  if (oauthError) return to('/login?error=auth')
  if (!code) return to('/login?error=auth')

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) return to('/login?error=auth')

  return to(next)
}

// Only allow same-app relative paths as a post-login destination.
function safeNext(next: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next
  return '/dashboard'
}
