# Harihar Raipur · हरिहर रायपुर

A tree-planting civic platform for Raipur. Citizens request trees near their homes;
the Forest Department (Van Vibhag) maps demand, plans and plants in the January/July
windows, and both sides track each tree's growth and care.

Two websites, one shared Supabase database:

| App | Folder | Who | What |
|-----|--------|-----|------|
| **Citizen app** | `apps/citizen` | Residents | Bilingual (EN/हिं) phone-first app: apply for trees, pin the spot, track applications, send growth updates, ask for help. |
| **Van Vibhag console** | `apps/admin` | Forest Dept officers | Dashboard: demand map, approve/reject requests, planting-plan calculator, tree monitoring, help desk, species catalog. |

Shared code (data types, Supabase client, reference data, i18n, domain maths,
map/chart components, styles) lives in `shared/` and is imported by both apps as `@shared/*`.

## Stack
Vite + React + TypeScript · Supabase (Postgres, schema `harihar`) · no backend server.
Open demo — no login. "My applications / My trees" are scoped to a per-browser device id.

## 1. Database setup
1. Open the consolidated Supabase project → **SQL Editor** → run `supabase/schema.sql`.
   It creates the `harihar` schema, tables, permissive RLS policies and seeds the species catalog.
2. **Project Settings → API → Exposed schemas** → add `harihar` and save.
3. Copy the project **URL** and **anon key** from the same API settings page.

## 2. Configure the apps
```bash
cp apps/citizen/.env.example apps/citizen/.env
cp apps/admin/.env.example   apps/admin/.env
# edit both .env files with your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
```

## 3. Run locally
```bash
npm install            # installs both workspaces
npm run dev:citizen    # http://localhost:5173
npm run dev:admin      # http://localhost:5174
```

## 4. Build
```bash
npm run build          # builds both apps into apps/*/dist
```

## 5. Deploy (Vercel — two projects)
Create two Vercel projects from this repo:

| | Citizen | Admin |
|-|---------|-------|
| Root Directory | `apps/citizen` | `apps/admin` |
| Build Command | `npm run build` | `npm run build` |
| Output Directory | `dist` | `dist` |
| Env vars | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | same |

(Vite is auto-detected. The shared folder is picked up because Vercel installs
from the repo root workspace.)

## Turning on login (before real users)
1. Run `supabase/migrations/002_auth_rls.sql` in the SQL editor. It replaces the open demo policies.
2. Authentication settings: enable **Anonymous sign-ins** and **Email**; keep Supabase rate limits on. Leave CAPTCHA off: the app does not send a CAPTCHA token yet, so login would fail.
3. Create officer users, then add each to `harihar.officers` (the SQL is at the top of the migration).
4. Set `VITE_REQUIRE_AUTH=true` for every deployed app and redeploy. Do steps 1 and 4 together:
   the old build stops working once the migration has run.

Citizens are identified by their browser session, so clearing browser data loses "My trees".

## Department accounts
Citizens use `/`, staff use `/department` (login always required).
1. Run `002_auth_rls.sql`, then `003_department_roles.sql` in the SQL editor.
2. Edge Functions: deploy `supabase/functions/admin-users` as `admin-users`, with
   "Verify JWT with legacy secret" off (the function checks the caller itself).
3. Create your own user in Authentication, then run the Super Admin SQL at the top of `003`.
4. Sign in at `/department` and create officer accounts in the **Accounts** tab.

Supabase sign-up stays on because citizens sign in anonymously. Anyone who
registers through the API gets no department access.

## The end-to-end loop
1. Citizen app → **Apply** for trees, pin the spot → request appears as *Received*.
2. Console → **Demand map / Requests** → the request is plotted and listed → **Approve**.
3. Console → **Planting plan** → see saplings/pits/labour/cost for the window →
   **Mark pits dug** → **Mark batch planted** (creates tree records).
4. Citizen app → **My trees** → the planted trees appear → add **growth updates** / **ask for help**.
5. Console → **Monitoring** (growth curves, survival) and **Help desk** (assign crews, resolve).
