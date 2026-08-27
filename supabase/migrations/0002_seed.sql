-- ============================================================================
-- Seed data for the prototype demo
-- ============================================================================
-- Safe to re-run: every insert is guarded with "on conflict do nothing".
-- Run this in the Supabase SQL Editor after 0001_initial_schema.sql.
-- ============================================================================

-- Single row of system configuration (spec defaults: 100 m radius, 10 min).
insert into public.system_settings (id, attendance_radius_m, session_expiry_minutes)
values (1, 100, 10)
on conflict (id) do nothing;

-- Demo modules. "System Analysis and Design" is the one used in the spec's
-- demo scenario.
insert into public.modules (name, code) values
  ('System Analysis and Design', 'BCS-2607'),
  ('Database Systems',            'BCS-2601'),
  ('Web Application Development',  'BCS-2604'),
  ('Data Structures and Algorithms', 'BCS-2602')
on conflict (code) do nothing;

-- ----------------------------------------------------------------------------
-- Promoting an admin
-- ----------------------------------------------------------------------------
-- There is no self-serve admin signup. After a user has logged in once and
-- completed onboarding, promote them by running (with your own email):
--
--   update public.profiles
--   set role = 'admin'
--   where google_email = 'you@example.com';
--
-- If you have NOT yet applied migration 0007, the profiles guard trigger will
-- reject that update ("Only an admin can change a profile role"). Either apply
-- 0007, or wrap the update:
--
--   alter table public.profiles disable trigger profiles_guard_privileged_columns;
--   update public.profiles set role = 'admin' where google_email = 'you@example.com';
--   alter table public.profiles enable trigger profiles_guard_privileged_columns;
--
-- Enrollments and lecturer/module assignments are managed from the admin
-- screens (build order phase 6) or seeded here once real profile ids exist.
