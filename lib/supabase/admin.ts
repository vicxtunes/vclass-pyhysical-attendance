import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env, serviceRoleKey } from '@/lib/env'
import type { Database } from '@/lib/types'

// Service-role client. Bypasses RLS — use ONLY in trusted server code after
// you have done your own authorization check. Never import this into a
// Client Component. Needed from build-order phase 4 onward; throws a clear
// error if SUPABASE_SERVICE_ROLE_KEY is not set.
export function createAdminClient() {
  return createSupabaseClient<Database>(env.supabaseUrl, serviceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}
