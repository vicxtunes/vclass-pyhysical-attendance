-- ============================================================================
-- Physical Attendance Tracking System — initial schema
-- ============================================================================
-- Source of truth for these tables is the spec's "Database" section:
--   Physical_Attendance_Tracking_System___Prototype_Development_Prompt.md#database
--
-- Apply this by pasting it into the Supabase SQL Editor (Dashboard → SQL Editor)
-- for the project, or via `supabase db push` if the CLI is later linked.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Enums
-- ----------------------------------------------------------------------------
create type public.user_role as enum ('student', 'lecturer', 'admin');
create type public.attendance_mode as enum ('online', 'physical');
create type public.attendance_status as enum ('pending', 'approved', 'flagged');
create type public.session_status as enum ('active', 'expired', 'closed');
create type public.sync_status as enum ('not_synced', 'synced', 'sync_failed');

-- ----------------------------------------------------------------------------
-- updated_at helper
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- profiles
-- ----------------------------------------------------------------------------
-- profiles.id === auth.users.id. auth_provider / provider_user_id are kept
-- generic (spec's "Authentication Note") so the identity provider can be
-- swapped without a data-model redesign.
create table public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  auth_provider       text not null default 'google',
  provider_user_id    text,
  google_email        text,
  full_name           text,
  role                public.user_role not null default 'student',
  vclass_id           text,
  vclass_id_verified  boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  -- Two profiles must never share the same VClass ID (spec: "unique constraint").
  constraint profiles_vclass_id_key unique (vclass_id),
  -- Enforce the VClass ID format at the database level as well as in the app.
  -- Pattern: VU-<3 letters>-<4 digits>-<4 digits>, e.g. VU-BCS-2607-3968.
  constraint profiles_vclass_id_format
    check (vclass_id is null or vclass_id ~ '^VU-[A-Z]{3}-[0-9]{4}-[0-9]{4}$'),
  -- Students carry a VClass ID; lecturers/admins do not need one.
  constraint profiles_student_has_vclass_id
    check (role <> 'student' or vclass_id is not null)
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- modules
-- ----------------------------------------------------------------------------
create table public.modules (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  code        text not null unique,
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- enrollments (student ↔ module)
-- ----------------------------------------------------------------------------
create table public.enrollments (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  module_id   uuid not null references public.modules (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint enrollments_student_module_key unique (student_id, module_id)
);

create index enrollments_student_id_idx on public.enrollments (student_id);
create index enrollments_module_id_idx on public.enrollments (module_id);

-- ----------------------------------------------------------------------------
-- attendance_sessions
-- ----------------------------------------------------------------------------
create table public.attendance_sessions (
  id               uuid primary key default gen_random_uuid(),
  module_id        uuid not null references public.modules (id) on delete restrict,
  lecturer_id      uuid not null references public.profiles (id) on delete restrict,
  room             text not null,
  latitude         double precision not null,
  longitude        double precision not null,
  started_at       timestamptz not null default now(),
  expires_at       timestamptz not null,
  status           public.session_status not null default 'active',
  attendance_mode  public.attendance_mode not null default 'physical',
  created_at       timestamptz not null default now()
);

create index attendance_sessions_lecturer_id_idx on public.attendance_sessions (lecturer_id);
create index attendance_sessions_module_id_idx on public.attendance_sessions (module_id);
create index attendance_sessions_status_idx on public.attendance_sessions (status);

-- ----------------------------------------------------------------------------
-- attendance_records
-- ----------------------------------------------------------------------------
-- Canonical field list is the spec's "Attendance Record" section. The
-- sync_* columns are reserved for future VClass sync and unused in the
-- prototype (nothing writes to them yet).
create table public.attendance_records (
  attendance_id          uuid primary key default gen_random_uuid(),
  session_id             uuid not null references public.attendance_sessions (id) on delete cascade,
  student_id             uuid not null references public.profiles (id) on delete cascade,
  vclass_id              text not null,
  student_name           text not null,
  module_id              uuid not null references public.modules (id) on delete restrict,
  module_name            text not null,
  lecturer_id            uuid not null references public.profiles (id) on delete restrict,
  attendance_mode        public.attendance_mode not null default 'physical',
  submitted_at           timestamptz not null default now(),
  approved_at            timestamptz,
  approved_by            uuid references public.profiles (id) on delete set null,
  status                 public.attendance_status not null default 'pending',
  student_latitude       double precision,
  student_longitude      double precision,
  lecture_latitude       double precision,
  lecture_longitude      double precision,
  distance_from_lecture  double precision,
  device_information     text,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  sync_status            public.sync_status not null default 'not_synced',
  synced_at              timestamptz,
  sync_error             text,

  -- Duplicate-submission prevention at the database level, not just app logic
  -- (spec: Security Requirements §5).
  constraint attendance_records_session_student_key unique (session_id, student_id)
);

create index attendance_records_session_id_idx on public.attendance_records (session_id);
create index attendance_records_student_id_idx on public.attendance_records (student_id);
create index attendance_records_lecturer_id_idx on public.attendance_records (lecturer_id);
create index attendance_records_status_idx on public.attendance_records (status);

create trigger attendance_records_set_updated_at
  before update on public.attendance_records
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- system_settings (single-row config table)
-- ----------------------------------------------------------------------------
create table public.system_settings (
  id                      integer primary key default 1,
  attendance_radius_m     integer not null default 100,
  session_expiry_minutes  integer not null default 10,
  updated_at              timestamptz not null default now(),
  updated_by              uuid references public.profiles (id) on delete set null,
  -- Guarantee there is never more than one settings row.
  constraint system_settings_singleton check (id = 1)
);

create trigger system_settings_set_updated_at
  before update on public.system_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Authorization helpers
-- ============================================================================
-- SECURITY DEFINER so these can read profiles without tripping the RLS
-- policies defined on profiles (which would otherwise recurse).
create or replace function public.current_role_name()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_role_name() = 'admin', false);
$$;

-- ============================================================================
-- Privilege-escalation guard on profiles
-- ============================================================================
-- RLS lets a user UPDATE their own profile row (needed to complete onboarding).
-- This trigger makes sure a non-admin cannot use that to promote themselves to
-- 'admin', flip vclass_id_verified, or move their row to another auth user.
create or replace function public.profiles_guard_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;

  if new.id <> old.id then
    raise exception 'Cannot change profile id';
  end if;
  if new.role <> old.role then
    raise exception 'Only an admin can change a profile role';
  end if;
  if new.vclass_id_verified <> old.vclass_id_verified then
    raise exception 'Only an admin can change vclass_id_verified';
  end if;
  -- Once a VClass ID is set it should not be silently rewritten by the student.
  if old.vclass_id is not null and new.vclass_id is distinct from old.vclass_id then
    raise exception 'Contact an admin to change your VClass ID';
  end if;

  return new;
end;
$$;

create trigger profiles_guard_privileged_columns
  before update on public.profiles
  for each row execute function public.profiles_guard_privileged_columns();

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles            enable row level security;
alter table public.modules             enable row level security;
alter table public.enrollments         enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records  enable row level security;
alter table public.system_settings     enable row level security;

-- ---- profiles -------------------------------------------------------------
create policy "profiles: read own or admin"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_admin());

-- A lecturer needs to see the names/VClass IDs of students who submitted
-- attendance for their sessions.
create policy "profiles: lecturer reads own-session students"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1
      from public.attendance_records ar
      where ar.student_id = profiles.id
        and ar.lecturer_id = auth.uid()
    )
  );

create policy "profiles: insert self as student or lecturer"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid() and role in ('student', 'lecturer'));

create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles: admin full access"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- modules ------------------------------------------------------------
create policy "modules: readable by any authenticated user"
  on public.modules for select
  to authenticated
  using (true);

create policy "modules: admin writes"
  on public.modules for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- enrollments ------------------------------------------------------
create policy "enrollments: student reads own"
  on public.enrollments for select
  to authenticated
  using (student_id = auth.uid() or public.is_admin());

create policy "enrollments: lecturer reads for taught modules"
  on public.enrollments for select
  to authenticated
  using (
    exists (
      select 1 from public.attendance_sessions s
      where s.module_id = enrollments.module_id
        and s.lecturer_id = auth.uid()
    )
  );

create policy "enrollments: admin writes"
  on public.enrollments for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- attendance_sessions --------------------------------------------
create policy "sessions: lecturer manages own"
  on public.attendance_sessions for all
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin())
  with check (lecturer_id = auth.uid() or public.is_admin());

-- Students may read a session they are enrolled for (needed to scan + submit).
create policy "sessions: enrolled student reads"
  on public.attendance_sessions for select
  to authenticated
  using (
    exists (
      select 1 from public.enrollments e
      where e.module_id = attendance_sessions.module_id
        and e.student_id = auth.uid()
    )
  );

-- ---- attendance_records --------------------------------------------
create policy "records: student reads own"
  on public.attendance_records for select
  to authenticated
  using (student_id = auth.uid());

create policy "records: student inserts own pending"
  on public.attendance_records for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and status = 'pending'
    and attendance_mode = 'physical'
  );

create policy "records: lecturer reads for own sessions"
  on public.attendance_records for select
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin());

create policy "records: lecturer updates for own sessions"
  on public.attendance_records for update
  to authenticated
  using (lecturer_id = auth.uid() or public.is_admin())
  with check (lecturer_id = auth.uid() or public.is_admin());

create policy "records: admin full access"
  on public.attendance_records for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- system_settings ----------------------------------------------
create policy "settings: readable by any authenticated user"
  on public.system_settings for select
  to authenticated
  using (true);

create policy "settings: admin writes"
  on public.system_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
