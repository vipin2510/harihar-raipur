import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseReady = !!(url && anon);
/** Turn on only after supabase/migrations/002_auth_rls.sql has been run. */
export const authOn = import.meta.env.VITE_REQUIRE_AUTH === 'true';

export type Role = 'citizen' | 'officer';

// Department accounts sign in with a User ID; Supabase Auth needs an email.
// Accounts made by hand in the dashboard can still sign in with their email.
export const toLoginEmail = (id: string) => {
  const v = id.trim().toLowerCase();
  return v.includes('@') ? v : `${v}@staff.harihar.invalid`;
};

// All tables live in the `harihar` schema (remember to expose it in the
// project's API settings). supabase-js scopes every query to this schema.
// Separate session storage per role, so an officer signing in on a shared phone
// doesn't wipe the citizen's identity (and with it "My trees").
const make = (role: Role) => createClient(url ?? 'http://localhost', anon ?? 'public-anon-key', {
  db: { schema: 'harihar' },
  // the department always signs in, so its session is always kept
  auth: { persistSession: authOn || role === 'officer', storageKey: 'hr-' + role },
});

const clients: Partial<Record<Role, SupabaseClient<any, any, any>>> = {};
const client = (role: Role) => (clients[role] ??= make(role) as SupabaseClient<any, any, any>);

export let currentRole: Role = 'citizen';
export let supabase = client('citizen');
export function setRole(role: Role) { currentRole = role; supabase = client(role); }

// Citizens sign in anonymously on first use; officers use the login screen.
let signingIn: Promise<void> | null = null;
export function ensureSession(): Promise<void> {
  if (!authOn || currentRole !== 'citizen') return Promise.resolve();
  const c = supabase;
  return (signingIn ??= (async () => {
    const { data } = await c.auth.getSession();
    if (data.session) return;
    const { error } = await c.auth.signInAnonymously();
    if (error) throw error;
  })().finally(() => { signingIn = null; }));
}
