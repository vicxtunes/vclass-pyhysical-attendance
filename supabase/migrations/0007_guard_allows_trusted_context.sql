-- ============================================================================
-- Let trusted server-side / DBA contexts change privileged profile columns
-- ============================================================================
-- profiles_guard_privileged_columns() blocked ANY update to role /
-- vclass_id_verified / vclass_id unless is_admin() was true. In the SQL Editor
-- (or from the service_role key) there is no end-user JWT, so auth.uid() is
-- null, is_admin() is false, and even a legitimate "promote this user to
-- admin" update failed with "Only an admin can change a profile role".
--
-- Fix: treat a null auth.uid() as a trusted context and allow the change. RLS
-- still decides who can reach this trigger at all — an ordinary authenticated
-- user only passes the "profiles: update own" policy, and always with a
-- non-null uid, so this does not widen what a normal user can do.
-- ============================================================================

create or replace function public.profiles_guard_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Trusted: no end-user JWT (SQL Editor / service_role / direct connection),
  -- or an actual admin.
  if auth.uid() is null or public.is_admin() then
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
  if old.vclass_id is not null and new.vclass_id is distinct from old.vclass_id then
    raise exception 'Contact an admin to change your VClass ID';
  end if;

  return new;
end;
$$;
