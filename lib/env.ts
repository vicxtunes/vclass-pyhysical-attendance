// Centralised, validated environment access. Import from here rather than
// reading process.env inline so a missing variable fails loudly with a clear
// message (CLAUDE.md: "stop and ask rather than stubbing in fake values").
//
// The checks are LAZY (getters / functions): a missing var throws when the
// value is first *used* at request time, not when this module is evaluated.
// Evaluating eagerly broke `next build` — Next imports every route's module
// graph to collect page data before any env is guaranteed to be present.
//
// NOTE: every process.env access below MUST use a literal key. Next only
// inlines NEXT_PUBLIC_* vars into the client bundle when referenced by literal
// name — `process.env[someVar]` resolves to undefined in the browser.

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. See .env.example.`,
    )
  }
  return value
}

export const env = {
  get supabaseUrl(): string {
    return required(
      'NEXT_PUBLIC_SUPABASE_URL',
      process.env.NEXT_PUBLIC_SUPABASE_URL,
    )
  },
  get supabaseAnonKey(): string {
    return required(
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    )
  },
  get appUrl(): string {
    return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(
      /\/$/,
      '',
    )
  },
}

// Server-only secrets — already lazy. Never call these from client code.

export function serviceRoleKey(): string {
  return required(
    'SUPABASE_SERVICE_ROLE_KEY',
    process.env.SUPABASE_SERVICE_ROLE_KEY,
  )
}

export function attendanceTokenSecret(): string {
  return required('ATTENDANCE_TOKEN_SECRET', process.env.ATTENDANCE_TOKEN_SECRET)
}
