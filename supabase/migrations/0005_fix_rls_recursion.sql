-- ============================================================================
-- Fix infinite recursion between RLS policies (Postgres error 42P17)
-- ============================================================================
-- Several policies checked membership by inlining `exists (select 1 from
-- <another RLS-protected table>)`. When two such policies reference each
-- other's table (attendance_sessions ↔ enrollments) Postgres recurses forever.
--
-- Same fix as the existing `is_admin()` helper: wrap each cross-table check in
-- a SECURITY DEFINER function. It runs as the table owner, bypasses RLS on the
-- tables it reads, and therefore cannot re-enter another policy.
-- ============================================================================

create or replace function public.student_is_enrolled(p_module_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.enrollments e
    where e.module_id = p_module_id
      and e.student_id = auth.uid()
  );
$$;

create or replace function public.lecturer_teaches_module(p_module_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.module_lecturers ml
    where ml.module_id = p_module_id
      and ml.lecturer_id = auth.uid()
  );
$$;

create or replace function public.lecturer_of_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.attendance_records ar
    where ar.student_id = p_student_id
      and ar.lecturer_id = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- attendance_sessions: enrolled student may read (was: inline select on
-- enrollments — the recursive half)
-- ----------------------------------------------------------------------------
drop policy if exists "sessions: enrolled student reads" on public.attendance_sessions;
create policy "sessions: enrolled student reads"
  on public.attendance_sessions for select
  to authenticated
  using (public.student_is_enrolled(module_id));

-- ----------------------------------------------------------------------------
-- enrollments: lecturer may read enrollments for modules they teach (was:
-- inline select on attendance_sessions — the other recursive half)
-- ----------------------------------------------------------------------------
drop policy if exists "enrollments: lecturer reads for taught modules" on public.enrollments;
create policy "enrollments: lecturer reads for taught modules"
  on public.enrollments for select
  to authenticated
  using (public.lecturer_teaches_module(module_id));

-- ----------------------------------------------------------------------------
-- attendance_sessions: lecturer opens a session only for an assigned module
-- (was: inline select on module_lecturers — not recursive, but tidy up)
-- ----------------------------------------------------------------------------
drop policy if exists "sessions: lecturer opens for assigned module" on public.attendance_sessions;
create policy "sessions: lecturer opens for assigned module"
  on public.attendance_sessions for insert
  to authenticated
  with check (
    public.is_admin()
    or (lecturer_id = auth.uid() and public.lecturer_teaches_module(module_id))
  );

-- ----------------------------------------------------------------------------
-- profiles: lecturer may read the profiles of students who submitted to one
-- of their sessions (was: inline select on attendance_records)
-- ----------------------------------------------------------------------------
drop policy if exists "profiles: lecturer reads own-session students" on public.profiles;
create policy "profiles: lecturer reads own-session students"
  on public.profiles for select
  to authenticated
  using (public.lecturer_of_student(id));
