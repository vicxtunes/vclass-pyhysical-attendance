-- ============================================================================
-- Phase 3 — enforce the student-submission rules at the database layer
-- ============================================================================
-- The Next server action already checks token / live session / enrollment /
-- radius before inserting a record. This migration makes those same checks
-- part of the RLS INSERT policy so a student cannot bypass the app and POST a
-- record straight to PostgREST with the anon key.
--
-- Security Requirements §4 (location) and §5 (duplicate prevention) both ask
-- for enforcement that survives an app bug — duplicates are already covered by
-- the unique (session_id, student_id) constraint; this adds the rest.
-- ============================================================================

-- Great-circle distance in metres (haversine). IMMUTABLE + plain SQL so it can
-- be used inside a policy expression cheaply.
create or replace function public.distance_meters(
  lat1 double precision, lon1 double precision,
  lat2 double precision, lon2 double precision
) returns double precision
language sql
immutable
as $$
  select 2 * 6371000 * asin(
    least(1, sqrt(
      power(sin(radians(lat2 - lat1) / 2), 2) +
      cos(radians(lat1)) * cos(radians(lat2)) *
      power(sin(radians(lon2 - lon1) / 2), 2)
    ))
  );
$$;

-- True when: the session exists, is still active and unexpired, matches the
-- module + lecturer the record claims, and the supplied student coordinates
-- are within the configured radius of the lecture location.
-- SECURITY DEFINER so it reads attendance_sessions / system_settings without
-- re-entering their RLS policies.
create or replace function public.attendance_submission_allowed(
  p_session_id  uuid,
  p_module_id   uuid,
  p_lecturer_id uuid,
  p_student_lat double precision,
  p_student_lon double precision
) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.attendance_sessions s
    cross join public.system_settings cfg
    where s.id = p_session_id
      and s.module_id = p_module_id
      and s.lecturer_id = p_lecturer_id
      and s.status = 'active'
      and s.expires_at > now()
      and public.distance_meters(s.latitude, s.longitude, p_student_lat, p_student_lon)
            <= cfg.attendance_radius_m
  );
$$;

-- ----------------------------------------------------------------------------
-- Replace the student INSERT policy with the fully-guarded version.
-- ----------------------------------------------------------------------------
drop policy if exists "records: student inserts own pending" on public.attendance_records;

create policy "records: student inserts own pending"
  on public.attendance_records for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and status = 'pending'
    and attendance_mode = 'physical'
    and student_latitude is not null
    and student_longitude is not null
    and public.student_is_enrolled(module_id)
    and public.attendance_submission_allowed(
          session_id, module_id, lecturer_id, student_latitude, student_longitude
        )
  );
