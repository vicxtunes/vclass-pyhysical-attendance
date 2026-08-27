# Database

Schema lives in `migrations/`, applied in filename order. The spec's
[Database](../Physical_Attendance_Tracking_System___Prototype_Development_Prompt.md#database)
section is authoritative for table shapes.

## Applying migrations (no CLI)

Open the Supabase Dashboard → **SQL Editor** for the project and run each file
in order:

1. `migrations/0001_initial_schema.sql` — tables, enums, constraints, RLS
   policies, auth helper functions.
2. `migrations/0002_seed.sql` — `system_settings` row + demo modules. Safe to
   re-run.
3. `migrations/0003_module_lecturers.sql` — lecturer ↔ module join table.
4. `migrations/0004_lecturer_self_assign_modules.sql` — lets a lecturer pick
   their own modules during onboarding.
5. `migrations/0005_fix_rls_recursion.sql` — replaces the mutually-recursive
   inline policy sub-selects (Postgres `42P17`) with SECURITY DEFINER helpers.
6. `migrations/0006_attendance_submission_guards.sql` — enforces enrollment +
   live session + location radius on the student INSERT policy so the app
   cannot be bypassed via a direct PostgREST call.
7. `migrations/0007_guard_allows_trusted_context.sql` — lets the SQL Editor /
   service_role promote an admin (the guard trigger previously blocked it).
8. `migrations/0008_enrollment_periods.sql` — `enrollment_periods` table,
   `modules.is_active`, `enrollments.period_id`; student self-enrollment RLS
   policies; scopes `student_is_enrolled()` to the open period; seeds an open
   "Current Term".

## Migrations

| File | Contents |
|---|---|
| `0001_initial_schema.sql` | `profiles`, `modules`, `enrollments`, `attendance_sessions`, `attendance_records`, `system_settings`; RLS on every table; `is_admin()` / `current_role_name()` helpers; privilege-escalation guard trigger on `profiles`. |
| `0002_seed.sql` | Default config (100 m radius, 10 min expiry) and four demo modules including `System Analysis and Design`. |
| `0003_module_lecturers.sql` | `module_lecturers` join table + RLS; tightens `attendance_sessions` INSERT to assigned modules. |
| `0004_lecturer_self_assign_modules.sql` | "lecturer manages own" RLS policy on `module_lecturers` for onboarding self-assignment. |
| `0005_fix_rls_recursion.sql` | `student_is_enrolled()` / `lecturer_teaches_module()` / `lecturer_of_student()` SECURITY DEFINER helpers; rewrites 4 policies to use them. |
| `0006_attendance_submission_guards.sql` | `distance_meters()` haversine + `attendance_submission_allowed()`; rewrites the student INSERT policy on `attendance_records` to enforce enrollment, live session and radius. |
| `0007_guard_allows_trusted_context.sql` | `profiles_guard_privileged_columns()` now treats a null `auth.uid()` (SQL Editor / service_role) as trusted, so admin promotion via SQL works. |
| `0008_enrollment_periods.sql` | `enrollment_periods` (one open at a time), `modules.is_active`, `enrollments.period_id` (uniqueness widened to `(student, module, period)`); `current_open_period_id()` / `module_is_active()` helpers; student self-enroll + drop RLS policies; `student_is_enrolled()` scoped to the open period; seeds an open "Current Term". |

## Roles

`profiles.role` is `student` / `lecturer` / `admin`. Onboarding only lets a user
pick student or lecturer. Promote an admin manually after they've signed in once:

```sql
update public.profiles set role = 'admin' where google_email = 'you@example.com';
```

The `profiles_guard_privileged_columns` trigger blocks a non-admin from changing
their own `role`, `vclass_id_verified`, or an already-set `vclass_id` via the
self-update RLS policy.

## Keeping the TS types in sync

`lib/types.ts` is a hand-maintained mirror of this schema. If the Supabase CLI
is linked later, regenerate it with `supabase gen types typescript`.
