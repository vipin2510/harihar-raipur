-- ============================================================================
-- Department roles. Run AFTER 002_auth_rls.sql. Deletes no data.
-- If 002 is ever re-run, run this again: 002 redefines is_officer().
--
-- First Super Admin: create the user in Authentication > Users (Auto Confirm),
-- then run once, with your own email:
--   insert into harihar.officers (user_id, role, full_name)
--   select id, 'super_admin', 'Super Admin' from auth.users where email = 'you@example.com'
--   on conflict (user_id) do update set role = 'super_admin', active = true;
-- ============================================================================
begin;

alter table harihar.officers add column if not exists login_id   text;
alter table harihar.officers add column if not exists full_name  text not null default '';
alter table harihar.officers add column if not exists role       text not null default 'officer'
  check (role in ('officer', 'super_admin'));
alter table harihar.officers add column if not exists active     boolean not null default true;
alter table harihar.officers add column if not exists created_by uuid;
create unique index if not exists officers_login_idx on harihar.officers (lower(login_id));

-- only the server (Edge Function) and the SQL editor touch this table
revoke all on harihar.officers from anon, authenticated;
grant select, insert, update, delete on harihar.officers to service_role;

-- every department policy goes through this, so deactivation applies at once
create or replace function harihar.is_officer() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from harihar.officers o where o.user_id = auth.uid() and o.active) $$;

create or replace function harihar.is_super_admin() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from harihar.officers o
     where o.user_id = auth.uid() and o.active and o.role = 'super_admin') $$;

-- the signed-in user's own department record, or null
create or replace function harihar.my_staff() returns json
  language sql stable security definer set search_path = '' as
$$ select json_build_object('user_id', o.user_id, 'login_id', coalesce(o.login_id, u.email),
     'full_name', o.full_name, 'role', o.role, 'active', o.active)
   from harihar.officers o join auth.users u on u.id = o.user_id
   where o.user_id = auth.uid() $$;

revoke execute on function harihar.is_officer(), harihar.is_super_admin(), harihar.my_staff() from public, anon;
grant execute on function harihar.is_officer(), harihar.is_super_admin(), harihar.my_staff() to authenticated, service_role;

commit;
