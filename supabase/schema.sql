-- ============================================================================
-- Harihar Raipur  ·  हरिहर रायपुर
-- Schema for the tree-planting civic platform (citizen app + Van Vibhag console)
-- Run this in the SQL editor of the consolidated Supabase project.
-- Afterwards: Dashboard → Project Settings → API → "Exposed schemas" → add `harihar`.
-- Open demo: no auth. RLS is enabled with permissive policies for anon.
-- ============================================================================

create schema if not exists harihar;

-- allow the API roles to use the schema
grant usage on schema harihar to anon, authenticated, service_role;
alter default privileges in schema harihar
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema harihar
  grant all on sequences to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type harihar.req_status as enum ('received','approved','pit_dug','planted','rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type harihar.tree_cond as enum ('thriving','ok','stressed','dying','dead');
exception when duplicate_object then null; end $$;

do $$ begin
  create type harihar.update_by as enum ('citizen','dept');
exception when duplicate_object then null; end $$;

do $$ begin
  create type harihar.help_status as enum ('open','assigned','resolved');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- reference: species (the planting "catalog" the console can manage)
-- ---------------------------------------------------------------------------
create table if not exists harihar.species (
  id         text primary key,
  en         text not null,
  hi         text not null,
  sci        text not null,
  use_en     text not null default '',
  use_hi     text not null default '',
  spacing_m  int  not null default 6,   -- metres between trees
  rate       int  not null default 60,  -- ₹ per sapling (indicative)
  h0         int  not null default 75,  -- typical planting height cm
  active     boolean not null default true,
  sort       int  not null default 0
);

-- ---------------------------------------------------------------------------
-- planning parameters (single row, editable in the console)
-- ---------------------------------------------------------------------------
create table if not exists harihar.params (
  id           int primary key default 1,
  buffer       int not null default 10,   -- sapling buffer %
  pits_per_day int not null default 10,
  manure_kg    int not null default 5,    -- kg per tree
  manure_rate  int not null default 8,    -- ₹ per kg
  guard_cost   int not null default 300,  -- ₹ per tree guard
  labour_rate  int not null default 450,  -- ₹ per labour day
  constraint params_singleton check (id = 1)
);

-- ---------------------------------------------------------------------------
-- human-readable code sequences
-- ---------------------------------------------------------------------------
create sequence if not exists harihar.req_seq;
create sequence if not exists harihar.tree_seq;
create sequence if not exists harihar.help_seq;

-- ---------------------------------------------------------------------------
-- requests (citizen applications)
-- ---------------------------------------------------------------------------
create table if not exists harihar.requests (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null default 'HR-' || lpad(nextval('harihar.req_seq')::text, 4, '0'),
  created_at  timestamptz not null default now(),
  name        text not null,
  phone       text not null,
  loc         text not null,              -- locality id (static reference in app)
  site        text not null,              -- site-type id
  space       text not null,              -- space id (s/m/l)
  addr        text not null default '',
  lat         double precision not null,
  lng         double precision not null,
  total       int not null default 0,
  batch       text not null,              -- planting window e.g. 'Jan 2027'
  status      harihar.req_status not null default 'received',
  planted_on  timestamptz,
  approved_on timestamptz,
  device_id   text                        -- browser identity (replaces demo "mine")
);
create index if not exists requests_status_idx on harihar.requests(status);
create index if not exists requests_batch_idx  on harihar.requests(batch);
create index if not exists requests_device_idx on harihar.requests(device_id);

-- ---------------------------------------------------------------------------
-- request items (species + qty per request)
-- ---------------------------------------------------------------------------
create table if not exists harihar.request_items (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references harihar.requests(id) on delete cascade,
  species    text not null references harihar.species(id),
  qty        int not null default 1
);
create index if not exists request_items_req_idx on harihar.request_items(request_id);

-- ---------------------------------------------------------------------------
-- trees (created when a batch is marked planted)
-- ---------------------------------------------------------------------------
create table if not exists harihar.trees (
  id         uuid primary key default gen_random_uuid(),
  code       text unique not null default 'T-' || lpad(nextval('harihar.tree_seq')::text, 4, '0'),
  request_id uuid references harihar.requests(id) on delete set null,
  species    text not null references harihar.species(id),
  loc        text not null,
  lat        double precision not null,
  lng        double precision not null,
  owner      text not null default '',
  device_id  text,
  planted_on timestamptz not null default now()
);
create index if not exists trees_loc_idx    on harihar.trees(loc);
create index if not exists trees_device_idx on harihar.trees(device_id);

-- ---------------------------------------------------------------------------
-- tree updates (growth log from citizens and crews)
-- ---------------------------------------------------------------------------
create table if not exists harihar.tree_updates (
  id        uuid primary key default gen_random_uuid(),
  tree_id   uuid not null references harihar.trees(id) on delete cascade,
  ts        timestamptz not null default now(),
  height_cm int not null,
  cond      harihar.tree_cond not null default 'ok',
  note      text not null default '',
  by        harihar.update_by not null default 'citizen',
  photo     text                          -- small data-URL (demo) or storage URL
);
create index if not exists tree_updates_tree_idx on harihar.tree_updates(tree_id, ts);

-- ---------------------------------------------------------------------------
-- help requests (water, manure, guard, pest, ...)
-- ---------------------------------------------------------------------------
create table if not exists harihar.help_requests (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null default 'H-' || lpad(nextval('harihar.help_seq')::text, 4, '0'),
  tree_id       uuid not null references harihar.trees(id) on delete cascade,
  type          text not null,            -- water/manure/guard/pest/leaning/replace/stake/other
  note          text not null default '',
  photo         text,
  urgent        boolean not null default false,
  phone         text not null default '',
  created_at    timestamptz not null default now(),
  status        harihar.help_status not null default 'open',
  assignee      text,
  resolved_note text,
  resolved_on   timestamptz,
  device_id     text
);
create index if not exists help_status_idx on harihar.help_requests(status);
create index if not exists help_tree_idx   on harihar.help_requests(tree_id);

-- ---------------------------------------------------------------------------
-- RLS — open demo: enable RLS, allow anon full access on every app table.
-- Tighten these when real auth is added.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'species','params','requests','request_items','trees','tree_updates','help_requests'
  ] loop
    execute format('alter table harihar.%I enable row level security;', t);
    execute format('drop policy if exists demo_all on harihar.%I;', t);
    execute format(
      'create policy demo_all on harihar.%I for all to anon, authenticated using (true) with check (true);',
      t
    );
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- seed: planning params
-- ---------------------------------------------------------------------------
insert into harihar.params (id) values (1)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- seed: species catalog
-- ---------------------------------------------------------------------------
insert into harihar.species (id,en,hi,sci,use_en,use_hi,spacing_m,rate,h0,sort) values
 ('jamun','Jamun','जामुन','Syzygium cumini','Fruit, dense shade','फल, घनी छाया',8,120,85,1),
 ('mango','Mango (Aam)','आम','Mangifera indica','Fruit, shade','फल, छाया',10,150,95,2),
 ('neem','Neem','नीम','Azadirachta indica','Shade, medicinal','छाया, औषधीय',6,60,70,3),
 ('peepal','Peepal','पीपल','Ficus religiosa','Sacred, dense shade','पवित्र, घनी छाया',10,80,80,4),
 ('bargad','Banyan (Bargad)','बरगद','Ficus benghalensis','Very large shade tree','विशाल छायादार वृक्ष',12,100,80,5),
 ('mahua','Mahua','महुआ','Madhuca longifolia','Native, flowers and fruit','देशी, फूल और फल',8,90,75,6),
 ('karanj','Karanj','करंज','Pongamia pinnata','Hardy, good for roadsides','मज़बूत, सड़क किनारे उपयुक्त',6,50,70,7),
 ('amla','Amla','आंवला','Phyllanthus emblica','Fruit, small canopy','फल, छोटा वृक्ष',5,90,70,8),
 ('arjun','Arjun','अर्जुन','Terminalia arjuna','Hardy, tall shade','मज़बूत, ऊँची छाया',8,70,90,9),
 ('gulmohar','Gulmohar','गुलमोहर','Delonix regia','Flowering shade','फूलदार छाया',8,60,80,10)
on conflict (id) do nothing;
