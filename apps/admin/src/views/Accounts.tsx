import React, { useCallback, useEffect, useState } from 'react';
import { staffAdmin } from '@shared/api';
import { useToast } from '@shared/store';
import type { Staff } from '@shared/auth';

const MIN = 10; // the server enforces this too

export function Accounts() {
  const toast = useToast();
  const [list, setList] = useState<Staff[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ loginId: '', fullName: '', password: '' });
  const [reset, setReset] = useState<{ userId: string; password: string } | null>(null);

  const load = useCallback(async () => {
    try { setList((await staffAdmin({ action: 'list' })).accounts); setErr(''); }
    catch (e: any) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function run(body: Record<string, unknown>, ok: string): Promise<boolean> {
    setBusy(true); setErr('');
    try { await staffAdmin(body); toast(ok); await load(); return true; }
    catch (e: any) { setErr(e.message); return false; }
    finally { setBusy(false); }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      {err && <p className="err" role="alert">{err}</p>}
      <form className="panel" onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ action: 'create', ...form }, 'Account created')) setForm({ loginId: '', fullName: '', password: '' });
      }}>
        <h2>New department account</h2>
        <div className="par">
          <div className="field"><label htmlFor="ac-id">User ID</label>
            <input id="ac-id" className="inp" required pattern="[A-Za-z0-9._\-]{3,32}" autoComplete="off" autoCapitalize="none" value={form.loginId} onChange={set('loginId')} /></div>
          <div className="field"><label htmlFor="ac-name">Name</label>
            <input id="ac-name" className="inp" required maxLength={80} autoComplete="off" value={form.fullName} onChange={set('fullName')} /></div>
          <div className="field"><label htmlFor="ac-pass">Password (min {MIN})</label>
            <input id="ac-pass" className="inp" type="password" required minLength={MIN} autoComplete="new-password" value={form.password} onChange={set('password')} /></div>
        </div>
        <button className="btn" disabled={busy} style={{ marginTop: 12 }}>Create account</button>
      </form>

      <div className="panel sec scroll">
        <h2>Accounts</h2>
        {!list ? <p className="muted">{err ? 'Could not load accounts.' : 'Loading…'}</p> : (
          <table className="tbl">
            <thead><tr><th>User ID</th><th>Name</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.user_id}>
                  <td>{a.login_id}</td>
                  <td>{a.full_name}</td>
                  <td>{a.role === 'super_admin' ? 'Super Admin' : 'Officer'}</td>
                  <td><span className={'chip ' + (a.active ? 'good' : 'bad')}>{a.active ? 'Active' : 'Deactivated'}</span></td>
                  <td>
                    {a.role === 'super_admin' ? <span className="tiny">Managed in Supabase</span>
                      : reset?.userId === a.user_id ? (
                        <form className="btns" onSubmit={async (e) => {
                          e.preventDefault();
                          if (await run({ action: 'resetPassword', ...reset }, 'Password reset')) setReset(null);
                        }}>
                          <input className="inp" style={{ width: 170 }} type="password" required minLength={MIN} autoFocus autoComplete="new-password"
                            aria-label={'New password for ' + a.login_id} placeholder="New password" value={reset.password}
                            onChange={(e) => setReset({ userId: a.user_id, password: e.target.value })} />
                          <button className="btn sm" disabled={busy}>Save</button>
                          <button type="button" className="btn sm ghost" onClick={() => setReset(null)}>Cancel</button>
                        </form>
                      ) : (
                        <div className="btns">
                          <button className="btn sm ghost" disabled={busy} onClick={() => setReset({ userId: a.user_id, password: '' })}>Reset password</button>
                          <button className={'btn sm ' + (a.active ? 'warn' : '')} disabled={busy} onClick={() => {
                            if (a.active && !confirm(`Deactivate ${a.login_id}? They lose access at once.`)) return;
                            run({ action: 'setActive', userId: a.user_id, active: !a.active }, a.active ? 'Account deactivated' : 'Account reactivated');
                          }}>{a.active ? 'Deactivate' : 'Reactivate'}</button>
                        </div>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
