-- ============================================================================
-- Login + row level security. Run AFTER schema.sql, in the Supabase SQL editor.
-- Adds columns, functions, policies and a private photo bucket. Deletes no data.
--
-- Before switching the apps over (VITE_REQUIRE_AUTH=true):
--   1. Authentication > Providers: enable "Anonymous sign-ins" (citizens) and Email (officers).
--   2. Authentication > Users: create each officer, then register them here:
--        insert into harihar.officers (user_id)
--        select id from auth.users where email = 'officer@example.com';
-- Rows created before this migration have no owner: only officers can see them.
-- Running this stops the old no-login build from reading or writing data.
-- ============================================================================
begin;

create table if not exists harihar.officers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table harihar.officers enable row level security;  -- no policies: managed from SQL only

create or replace function harihar.is_officer() returns boolean
  language sql stable security definer set search_path = '' as
$$ select exists (select 1 from harihar.officers o where o.user_id = auth.uid()) $$;

alter table harihar.requests      add column if not exists owner_id uuid default auth.uid();
alter table harihar.trees         add column if not exists owner_id uuid;
alter table harihar.help_requests add column if not exists owner_id uuid default auth.uid();
create index if not exists requests_owner_idx on harihar.requests(owner_id);
create index if not exists trees_owner_idx    on harihar.trees(owner_id);
create index if not exists help_owner_idx     on harihar.help_requests(owner_id);

-- A tree belongs to whoever applied for it.
create or replace function harihar.set_tree_owner() returns trigger
  language plpgsql security definer set search_path = '' as
$$ begin
  select r.owner_id into new.owner_id from harihar.requests r where r.id = new.request_id;
  return new;
end $$;
drop trigger if exists tree_owner on harihar.trees;
create trigger tree_owner before insert on harihar.trees
  for each row execute function harihar.set_tree_owner();

-- Home screen totals, without exposing anyone's rows.
create or replace function harihar.public_stats(p_batch text) returns json
  language sql stable security definer set search_path = '' as
$$ select json_build_object(
  'planted', (select count(*) from harihar.trees),
  'season',  (select count(*) from harihar.requests where batch = p_batch)) $$;

revoke all on all tables in schema harihar from anon;
revoke truncate, references, trigger on all tables in schema harihar from authenticated;
revoke all on harihar.officers from authenticated;
grant usage on all sequences in schema harihar to authenticated;
grant execute on all functions in schema harihar to authenticated;

do $$
declare t text; p record;
begin
  foreach t in array array['species','params','requests','request_items','trees','tree_updates','help_requests'] loop
    execute format('alter table harihar.%I enable row level security', t);
    for p in select policyname from pg_policies where schemaname = 'harihar' and tablename = t loop
      execute format('drop policy %I on harihar.%I', p.policyname, t);
    end loop;
    execute format('create policy officer_all on harihar.%I for all to authenticated
      using (harihar.is_officer()) with check (harihar.is_officer())', t);
  end loop;
end $$;

-- citizens (anonymous sign-ins use the "authenticated" role)
create policy read_species on harihar.species for select to authenticated using (true);
create policy read_params  on harihar.params  for select to authenticated using (true);

create policy own_read on harihar.requests for select to authenticated using (owner_id = auth.uid());
create policy own_add  on harihar.requests for insert to authenticated
  with check (owner_id = auth.uid() and status = 'received' and total = 1);
create policy own_undo on harihar.requests for delete to authenticated
  using (owner_id = auth.uid() and status = 'received');

create policy own_read on harihar.request_items for select to authenticated
  using (exists (select 1 from harihar.requests r where r.id = request_id and r.owner_id = auth.uid()));
-- one tree per application
create policy own_add on harihar.request_items for insert to authenticated
  with check (qty = 1 and exists (select 1 from harihar.requests r
    where r.id = request_id and r.owner_id = auth.uid() and r.status = 'received'));
create unique index if not exists one_item_per_request on harihar.request_items(request_id);

create policy own_read on harihar.trees for select to authenticated using (owner_id = auth.uid());

create policy own_read on harihar.tree_updates for select to authenticated
  using (exists (select 1 from harihar.trees t where t.id = tree_id and t.owner_id = auth.uid()));
create policy own_add on harihar.tree_updates for insert to authenticated
  with check (by = 'citizen' and exists (select 1 from harihar.trees t where t.id = tree_id and t.owner_id = auth.uid()));

create policy own_read on harihar.help_requests for select to authenticated using (owner_id = auth.uid());
create policy own_add  on harihar.help_requests for insert to authenticated
  with check (owner_id = auth.uid() and status = 'open' and assignee is null
    and exists (select 1 from harihar.trees t where t.id = tree_id and t.owner_id = auth.uid()));

-- photos: private bucket, one folder per user
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('harihar-photos', 'harihar-photos', false, 524288, array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists harihar_photo_add  on storage.objects;
drop policy if exists harihar_photo_read on storage.objects;
create policy harihar_photo_add on storage.objects for insert to authenticated
  with check (bucket_id = 'harihar-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy harihar_photo_read on storage.objects for select to authenticated
  using (bucket_id = 'harihar-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or harihar.is_officer()));

commit;
