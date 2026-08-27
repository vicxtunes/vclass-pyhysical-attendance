-- ============================================================================
-- Enrollment periods + student self-enrollment + module active flag
-- ============================================================================
-- Product decision (2026-08-27): students choose their own modules each period
-- (this stands in for the enrollment data that would come from VClass). An
-- admin opens a period, students pick, the admin ends it and opens the next.
-- Enrollments are tagged with their period so past attendance history survives
-- a re-pick.
-- ============================================================================

create table public.enrollment_periods (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  status      text not null default 'open' check (status in ('open', 'ended')),
  opened_at   timestamptz not null default now(),
  ended_at    timestamptz,
  opened_by   uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- At most one period may be open at a time.
create unique index enrollment_periods_single_open
  on public.enrollment_periods (status)
  where status = 'open';

alter table public.enrollment_periods enable row level security;

create policy "periods: readable by any authenticated user"
  on public.enrollment_periods for select
  to authenticated
  using (true);

create policy "periods: admin writes"
  on public.enrollment_periods for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- modules.is_active — only active modules can be enrolled in / picked
-- ----------------------------------------------------------------------------
alter table public.modules
  add column is_active boolean not null default true;

-- ----------------------------------------------------------------------------
-- enrollments.period_id — which period this enrollment belongs to
-- ----------------------------------------------------------------------------
alter table public.enrollments
  add column period_id uuid references public.enrollment_periods (id) on delete cascade;

alter table public.enrollments
  drop constraint enrollments_student_module_key;

alter table public.enrollments
  add constraint enrollments_student_module_period_key
  unique (student_id, module_id, period_id);

create index enrollments_period_id_idx on public.enrollments (period_id);

-- ----------------------------------------------------------------------------
-- Helpers (SECURITY DEFINER so they don't re-enter RLS)
-- ----------------------------------------------------------------------------
create or replace function public.current_open_period_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.enrollment_periods where status = 'open' limit 1;
$$;

create or replace function public.module_is_active(p_module_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_active from public.modules where id = p_module_id), false);
$$;

-- Enrollment is now scoped to the currently-open period: a session that runs
-- "now" checks the student picked that module for the current term.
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
      and e.period_id = public.current_open_period_id()
  );
$$;

-- ----------------------------------------------------------------------------
-- Student self-enrollment policies (admin "enrollments: admin writes" stays)
-- ----------------------------------------------------------------------------
create policy "enrollments: student self-enrolls in open period"
  on public.enrollments for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and period_id is not null
    and period_id = public.current_open_period_id()
    and public.module_is_active(module_id)
  );

create policy "enrollments: student drops while period open"
  on public.enrollments for delete
  to authenticated
  using (
    student_id = auth.uid()
    and period_id = public.current_open_period_id()
  );

-- ----------------------------------------------------------------------------
-- Seed: an initial open period, and attach any pre-existing enrollments to it
-- ----------------------------------------------------------------------------
insert into public.enrollment_periods (name, status)
values ('Current Term', 'open');

update public.enrollments
set period_id = public.current_open_period_id()
where period_id is null;
