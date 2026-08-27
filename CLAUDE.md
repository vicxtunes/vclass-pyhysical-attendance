# CLAUDE.md

This file gives Claude Code standing context for this project. Read it at the start of every session before writing code.

## What this project is

A prototype physical-attendance tracking system for a university. Full functional spec lives at:

`./Physical_Attendance_Tracking_System___Prototype_Development_Prompt.md`

Read that file in full before starting any feature — it is the source of truth for requirements, database schema, and business rules. This CLAUDE.md only covers *how to build it*, not *what to build*.

## Tech stack (fixed — do not substitute without asking)

- Next.js (App Router) + TypeScript
- Supabase (Auth + Postgres)
- Google OAuth via Supabase Auth
- Tailwind CSS
- A QR code generation library (client-side) + a QR scanning library (camera access)
- Browser Geolocation API

## Environment variables needed

Create a `.env.local` (never commit this) with:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # server-side only, never exposed to client
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

If any of these are missing, stop and ask rather than stubbing in fake values that might get committed accidentally.

## Database

- All schema changes go through Supabase migrations (`supabase/migrations/`), not manual dashboard edits — so the schema is reproducible and reviewable.
- Table definitions are in the spec's [Database](./Physical_Attendance_Tracking_System___Prototype_Development_Prompt.md#database) section — treat that as authoritative, including the noted unique constraints (`vclass_id` on `profiles`, `(session_id, student_id)` on `attendance_records`).
- Use Row Level Security (RLS) policies from the start, not as an afterthought — students should only be able to read/write their own attendance records; lecturers should only manage sessions they own; admins have broader access.

## Build order (do not build everything at once)

Work through these phases in order. Each phase should be independently demoable before moving to the next.

1. **Auth + profiles** — Google OAuth login, profile creation/completion flow for both students and lecturers, `vclass_id` format validation.
2. **Lecturer: start a session** — module selection, room entry, geolocation capture, session creation, QR code generation and display with expiry countdown.
3. **Student: scan and submit** — QR scan, session validity check, location-radius check, duplicate-submission check, creates a `pending` attendance record.
4. **Lecturer: verification dashboard** — list of pending submissions for the active session, Approve All / Approve / Flag actions.
5. **Dashboards** — student attendance history + percentage, lecturer attendance summary per module.
6. **Admin basics** — system settings (radius, expiry), module/enrollment management.
7. **Polish** — status badges, empty states, error states (expired session, out-of-radius, location permission denied).

Do not jump ahead to dashboards or admin screens before the core session → scan → approve loop in steps 1–4 works end to end — that loop is the entire point of the prototype.

## Conventions

- TypeScript strict mode on.
- Keep Supabase queries in a thin data-access layer (e.g. `lib/db/`), not scattered inline in components — makes it easier to swap auth providers or add the future VClass sync layer without touching UI code.
- Server-side validation for everything security-relevant (location radius, session expiry, duplicate checks) — never trust client-side checks alone, even though the UI should also give immediate feedback.
- Match the spec's exact status vocabulary: `pending`, `approved`, `flagged` — don't introduce synonyms like `confirmed` or `rejected` elsewhere in code.

## Known simplifications (intentional, not bugs)

- No biometric or facial verification — out of scope for this prototype (see spec).
- One active session per lecturer/module-room at a time — enforced in application logic, not a DB constraint, for now.
- No live VClass sync — the schema reserves `sync_status`/`synced_at`/`sync_error` fields for later, but nothing writes to them yet.

## When something in the spec is ambiguous

Ask before guessing, especially for anything touching security (auth, location validation, duplicate prevention) or the database schema. It's cheaper to ask than to redo a migration later.