-- ============================================================================
-- module_lecturers — which modules a lecturer is assigned to teach
-- ============================================================================
-- Not in the original spec schema, but the lecturer dashboard ("My Modules")
-- and "select the module being taught" both need it. Mirrors `enrollments`
-- (student ↔ module). Populated by the lecturer during onboarding (see
-- migration 0004 for the self-manage RLS policy); an admin can override later
-- (build-order phase 6). The SQL snippet at the bottom is a manual fallback.
-- ============================================================================

create table public.module_lecturers (
  id           uuid primary key default gen_random_uuid(),
  module_id    uuid not null references public.modules (id) on delete cascade,
  lecturer_id  uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  constraint module_lecturers_module_lecturer_key unique (module_id, lecturer_id)
);

create index module_lecturers_lecturer_id_idx on public.module_lecturers (lecturer_id);
create index module_lecturers_module_id_idx on public.module_lecturers (module_id);

alter table public.module_lecturers enable row level security;

create policy "module_lecturers: lecturer reads own"
  on public.module_lecturers for select
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin());

create policy "module_lecturers: admin writes"
  on public.module_lecturers for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- Tighten attendance_sessions: a lecturer may only open a session for a module
-- they are assigned to (or an admin acting on anyone's behalf).
-- ----------------------------------------------------------------------------
drop policy if exists "sessions: lecturer manages own" on public.attendance_sessions;

create policy "sessions: lecturer reads/updates own"
  on public.attendance_sessions for select
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin());

create policy "sessions: lecturer opens for assigned module"
  on public.attendance_sessions for insert
  to authenticated
  with check (
    public.is_admin()
    or (
      lecturer_id = auth.uid()
      and exists (
        select 1 from public.module_lecturers ml
        where ml.module_id = attendance_sessions.module_id
          and ml.lecturer_id = auth.uid()
      )
    )
  );

create policy "sessions: lecturer updates own"
  on public.attendance_sessions for update
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin())
  with check (lecturer_id = auth.uid() or public.is_admin());

create policy "sessions: lecturer deletes own"
  on public.attendance_sessions for delete
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin());

-- ----------------------------------------------------------------------------
-- Demo assignment. Replace the email with the account you log in as, run this
-- once, and that lecturer will be able to start sessions for these modules.
-- ----------------------------------------------------------------------------
--   insert into public.module_lecturers (module_id, lecturer_id)
--   select m.id, p.id
--   from public.modules m
--   cross join public.profiles p
--   where p.google_email = 'you@example.com'
--     and p.role = 'lecturer'
--     and m.code in ('BCS-2607', 'BCS-2601')
--   on conflict do nothing;
