// Centralised, validated environment access. Import from here rather than
// reading process.env inline so a missing variable fails loudly and early
// (CLAUDE.md: "stop and ask rather than stubbing in fake values").
//
// NOTE: every process.env access below MUST use a literal key. Next/Turbopack
// only inlines NEXT_PUBLIC_* vars into the client bundle when referenced by
// literal name — `process.env[someVar]` resolves to undefined in the browser.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. See .env.example.`,
    )
  }
  return value
}

export const env = {
  supabaseUrl: required(
    'NEXT_PUBLIC_SUPABASE_URL',
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  ),
  supabaseAnonKey: required(
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ),
  appUrl: (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(
    /\/$/,
    '',
  ),
}

// Server-only secrets — lazy, so importing this module in a Client Component
// doesn't throw. Never call these from client code.

export function serviceRoleKey(): string {
  return required('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export function attendanceTokenSecret(): string {
  return required('ATTENDANCE_TOKEN_SECRET', process.env.ATTENDANCE_TOKEN_SECRET)
}
