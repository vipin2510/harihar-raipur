import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseReady = !!(url && anon);

// All tables live in the `harihar` schema (remember to expose it in the
// project's API settings). supabase-js scopes every query to this schema.
export const supabase = createClient(url ?? 'http://localhost', anon ?? 'public-anon-key', {
  db: { schema: 'harihar' },
  auth: { persistSession: false },
});
