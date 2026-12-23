// Department account management. Runs on Supabase, so the service-role key
// never reaches the browser. Every call is checked: active Super Admin only.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const LOGIN_ID = /^[a-z0-9._-]{3,32}$/;
const EMAIL_DOMAIN = 'staff.harihar.invalid'; // keep in step with shared/supabase.ts
const MIN_PASSWORD = 10;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      db: { schema: 'harihar' },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: who, error: whoErr } = await admin.auth.getUser(token);
    if (whoErr || !who.user) return reply({ error: 'Please sign in again.' }, 401);
    const me = await admin.from('officers').select('role, active').eq('user_id', who.user.id).maybeSingle();
    if (me.error) throw me.error;
    if (!me.data?.active || me.data.role !== 'super_admin') return reply({ error: 'Only a Super Admin can do this.' }, 403);

    const body = await req.json().catch(() => ({}));
    const password = typeof body.password === 'string' ? body.password : '';
    const weak = () => reply({ error: `Password needs at least ${MIN_PASSWORD} characters.` }, 400);

    if (body.action === 'list') {
      const { data, error } = await admin.from('officers')
        .select('user_id, login_id, full_name, role, active, added_at').order('added_at');
      if (error) throw error;
      const accounts = await Promise.all((data || []).map(async (o: any) => {
        if (o.login_id) return o;
        const u = await admin.auth.admin.getUserById(o.user_id);
        return { ...o, login_id: u.data.user?.email ?? '(unknown)' };
      }));
      return reply({ accounts });
    }

    if (body.action === 'create') {
      const loginId = String(body.loginId || '').trim().toLowerCase();
      const fullName = String(body.fullName || '').trim().slice(0, 80);
      if (!LOGIN_ID.test(loginId)) return reply({ error: 'User ID: 3 to 32 letters, numbers, dot, dash or underscore.' }, 400);
      if (!fullName) return reply({ error: 'Enter the person\'s name.' }, 400);
      if (password.length < MIN_PASSWORD) return weak();
      const made = await admin.auth.admin.createUser({
        email: `${loginId}@${EMAIL_DOMAIN}`, password, email_confirm: true,
      });
      if (made.error) return reply({ error: /already/i.test(made.error.message) ? 'That User ID already exists.' : made.error.message }, 400);
      const added = await admin.from('officers').insert({
        user_id: made.data.user.id, login_id: loginId, full_name: fullName, role: 'officer', created_by: who.user.id,
      });
      if (added.error) { // don't leave a login with no department record
        await admin.auth.admin.deleteUser(made.data.user.id);
        throw added.error;
      }
      return reply({ ok: true });
    }

    if (body.action === 'setActive' || body.action === 'resetPassword') {
      const userId = String(body.userId || '');
      const target = await admin.from('officers').select('role').eq('user_id', userId).maybeSingle();
      if (target.error) throw target.error;
      if (!target.data) return reply({ error: 'Account not found.' }, 404);
      // Super Admins are managed from the Supabase dashboard only
      if (target.data.role === 'super_admin') return reply({ error: 'Super Admin accounts can\'t be changed here.' }, 403);

      if (body.action === 'resetPassword') {
        if (password.length < MIN_PASSWORD) return weak();
        const r = await admin.auth.admin.updateUserById(userId, { password });
        if (r.error) throw r.error;
        return reply({ ok: true });
      }
      const active = body.active === true;
      // the row is what the database rules check, so it changes first
      const up = await admin.from('officers').update({ active }).eq('user_id', userId);
      if (up.error) throw up.error;
      const ban = await admin.auth.admin.updateUserById(userId, { ban_duration: active ? 'none' : '876000h' });
      if (ban.error) throw ban.error;
      return reply({ ok: true });
    }

    return reply({ error: 'Unknown action.' }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: 'Something went wrong on the server.' }, 500);
  }
});
