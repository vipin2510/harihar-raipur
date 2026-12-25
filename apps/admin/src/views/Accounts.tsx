import React, { useCallback, useEffect, useState } from 'react';
import { staffAdmin } from '@shared/api';
import { useToast } from '@shared/store';
import type { Staff } from '@shared/auth';
import { useL } from '../lang';
import { Icon } from '@shared/components/ui';

const MIN = 10; // the server enforces this too

export function Accounts() {
  const toast = useToast();
  const { tx } = useL();
  const [list, setList] = useState<Staff[] | null>(null);
  const [err, setErr] = useState('');
  const [adding, setAdding] = useState(false);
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
      {!adding ? (
        <button className="btn block" style={{ marginBottom: 14 }} onClick={() => setAdding(true)}>+ {tx('New staff account', 'नया स्टाफ खाता')}</button>
      ) : (
        <form className="panel" style={{ marginBottom: 14 }} onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ action: 'create', ...form }, tx('Account created', 'खाता बन गया'))) { setForm({ loginId: '', fullName: '', password: '' }); setAdding(false); }
        }}>
          <h2>{tx('New staff account', 'नया स्टाफ खाता')}</h2>
          <div className="par">
            <div className="field"><label htmlFor="ac-name">{tx('Name', 'नाम')}</label>
              <input id="ac-name" className="inp" required maxLength={80} autoComplete="off" value={form.fullName} onChange={set('fullName')} /></div>
            <div className="field"><label htmlFor="ac-id">{tx('User ID (English)', 'यूज़र ID (अंग्रेज़ी में)')}</label>
              <input id="ac-id" className="inp" required pattern="[A-Za-z0-9._\-]{3,32}" autoComplete="off" autoCapitalize="none" value={form.loginId} onChange={set('loginId')} /></div>
            <div className="field"><label htmlFor="ac-pass">{tx(`Password (${MIN} letters or more)`, `पासवर्ड (${MIN} या ज़्यादा अक्षर)`)}</label>
              <input id="ac-pass" className="inp" type="password" required minLength={MIN} autoComplete="new-password" value={form.password} onChange={set('password')} /></div>
          </div>
          <div className="nav2">
            <button className="btn" disabled={busy}>✓ {tx('Create', 'बनाएँ')}</button>
            <button type="button" className="btn ghost" onClick={() => setAdding(false)}>{tx('Cancel', 'रद्द करें')}</button>
          </div>
        </form>
      )}

      {!list ? <p className="muted">{err ? tx('Could not load accounts.', 'खाते लोड नहीं हुए।') : tx('Loading…', 'लोड हो रहा है…')}</p> : (
        <div className="cardgrid">
          {list.map((a) => (
            <div className={'card' + (a.active ? '' : ' off')} key={a.user_id}>
              <div className="head">
                <i className="badge good"><Icon name="user" /></i>
                <div><h3>{a.full_name || a.login_id}</h3><div className="tiny">{a.login_id} · {a.role === 'super_admin' ? 'Super Admin' : tx('Officer', 'अधिकारी')}</div></div>
                <span className={'chip ' + (a.active ? 'good' : 'bad')}>{a.active ? tx('Active', 'चालू') : tx('Stopped', 'बंद')}</span>
              </div>
              {a.role === 'super_admin' ? <p className="tiny">{tx('Ask the technical team to change this account.', 'यह खाता बदलने के लिए तकनीकी टीम से कहें।')}</p>
                : reset?.userId === a.user_id ? (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (await run({ action: 'resetPassword', ...reset }, tx('Password changed', 'पासवर्ड बदल गया'))) setReset(null);
                  }}>
                    <input className="inp" style={{ marginTop: 10 }} type="password" required minLength={MIN} autoFocus autoComplete="new-password"
                      aria-label={tx('New password for ', 'नया पासवर्ड: ') + a.login_id} placeholder={tx('New password', 'नया पासवर्ड')} value={reset.password}
                      onChange={(e) => setReset({ userId: a.user_id, password: e.target.value })} />
                    <div className="nav2">
                      <button className="btn" disabled={busy}>✓ {tx('Save', 'सहेजें')}</button>
                      <button type="button" className="btn ghost" onClick={() => setReset(null)}>{tx('Cancel', 'रद्द करें')}</button>
                    </div>
                  </form>
                ) : (
                  <div className="nav2">
                    <button className="btn ghost" disabled={busy} onClick={() => setReset({ userId: a.user_id, password: '' })}><Icon name="key" />{tx('Password', 'पासवर्ड')}</button>
                    <button className={'btn ' + (a.active ? 'warn' : '')} disabled={busy} onClick={() => {
                      if (a.active && !confirm(tx(`Stop ${a.login_id}? They cannot sign in after this.`, `${a.login_id} को बंद करें? फिर वे लॉगिन नहीं कर पाएँगे।`))) return;
                      run({ action: 'setActive', userId: a.user_id, active: !a.active }, a.active ? tx('Account stopped', 'खाता बंद हुआ') : tx('Account started', 'खाता चालू हुआ'));
                    }}><Icon name={a.active ? 'close' : 'check'} />{a.active ? tx('Stop', 'बंद करें') : tx('Start', 'चालू करें')}</button>
                  </div>
                )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
