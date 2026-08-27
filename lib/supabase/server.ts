import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { env } from '@/lib/env'
import type { Database } from '@/lib/types'

// Server-side Supabase client bound to the request cookies. Create a new one
// per request — never share across requests.
//
// Writing cookies from a Server Component throws; that's expected. The proxy
// (proxy.ts) is responsible for refreshing the session and writing cookies
// back, so the try/catch here is a safe no-op in that context.
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Called from a Server Component — ignore. Proxy handles the refresh.
        }
      },
    },
  })
}
