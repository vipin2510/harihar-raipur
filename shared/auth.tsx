import React, { createContext, useContext, useEffect, useState } from 'react';
import { setRole, supabase, toLoginEmail, Role } from './supabase';

export interface Staff { user_id: string; login_id: string; full_name: string; role: 'officer' | 'super_admin'; active: boolean; }

const StaffCtx = createContext<Staff | null>(null);
export const useStaff = () => useContext(StaffCtx);

// Picks the Supabase client for this view and, for the department, requires a
// login. The database rules are what protect the data; this is the front door.
export function AuthGate({ role, children }: { role: Role; children: React.ReactNode }) {
  setRole(role); // before any child fetches
  return role === 'officer' ? <DepartmentGate>{children}</DepartmentGate> : <>{children}</>;
}

function DepartmentGate({ children }: { children: React.ReactNode }) {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [state, setState] = useState<'checking' | 'out' | 'denied' | 'in'>('checking');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [hi, setHi] = useState(() => { try { return localStorage.getItem('harihar-lang') === 'hi'; } catch { return false; } });
  const tx = (en: string, h: string) => (hi ? h : en);
  function switchLang() {
    try { localStorage.setItem('harihar-lang', hi ? 'en' : 'hi'); } catch { /* ignore */ }
    setHi(!hi);
  }

  async function check() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setState('out'); return; }
    const r = await supabase.rpc('my_staff');
    if (r.error) { // keep an open console on a network blip; never open a new one
      setErr(r.error.message); setState((s) => (s === 'in' ? s : 'out')); return;
    }
    const me = r.data as Staff | null;
    if (me?.active) { setStaff(me); setState('in'); } else { setStaff(null); setState('denied'); }
  }
  useEffect(() => {
    check();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') { setStaff(null); setState('out'); }
    });
    // notice a deactivation when the officer comes back to the tab
    window.addEventListener('focus', check);
    return () => { data.subscription.unsubscribe(); window.removeEventListener('focus', check); };
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: toLoginEmail(userId), password });
    if (error) {
      setErr(/invalid login/i.test(error.message) ? tx('Wrong User ID or password.', 'यूज़र ID या पासवर्ड गलत है।')
        : /banned/i.test(error.message) ? tx('This account has been stopped. Contact the Super Admin.', 'यह खाता बंद है। Super Admin से बात करें।')
        : error.message);
    } else { setPassword(''); await check(); }
    setBusy(false);
  }

  if (state === 'in' && staff) return <StaffCtx.Provider value={staff}>{children}</StaffCtx.Provider>;
  if (state === 'checking') return <div className="center"><p className="muted">{tx('Loading…', 'लोड हो रहा है…')}</p></div>;
  return (
    <div className="center">
      <div className="panel login">
        <img className="logomark" src="/harihar-logo.webp" alt="" width={34} height={34} />
        <button type="button" className="langbtn" onClick={switchLang}>{hi ? 'English' : 'हिन्दी'}</button>
        <h2>{tx('Department sign in', 'विभाग लॉगिन')}</h2>
        <p className="tiny">{tx('Van Vibhag staff only. Accounts are created by the Super Admin.', 'केवल वन विभाग स्टाफ के लिए। खाता Super Admin बनाते हैं।')}</p>
        {state === 'denied' ? (
          <>
            <p className="err" role="alert">{tx('This account does not have department access.', 'इस खाते को विभाग में प्रवेश नहीं है।')}</p>
            <button className="btn block" onClick={() => supabase.auth.signOut()}>{tx('Sign out', 'लॉग आउट')}</button>
          </>
        ) : (
          <form onSubmit={signIn}>
            <div className="field"><label htmlFor="of-id">{tx('User ID', 'यूज़र ID')}</label>
              <input id="of-id" className="inp" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={userId} onChange={(e) => setUserId(e.target.value)} />
            </div>
            <div className="field"><label htmlFor="of-pass">{tx('Password', 'पासवर्ड')}</label>
              <input id="of-pass" className="inp" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {err && <div className="err" role="alert">{err}</div>}
            <button className="btn block" disabled={busy}>{busy ? '…' : tx('Sign in', 'लॉगिन करें')}</button>
          </form>
        )}
        <a href="/">← {tx('Citizen app', 'नागरिक ऐप')}</a>
      </div>
    </div>
  );
}
