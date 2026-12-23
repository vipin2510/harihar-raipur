import React, { useEffect, useState } from 'react';
import { authOn, setRole, supabase, Role } from './supabase';

// Picks the Supabase client for this view and, for officers, requires a login.
// The database rules are what protect the data; this is only the front door.
export function AuthGate({ role, children }: { role: Role; children: React.ReactNode }) {
  setRole(role); // before any child fetches
  return authOn && role === 'officer' ? <OfficerGate>{children}</OfficerGate> : <>{children}</>;
}

function OfficerGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<'checking' | 'out' | 'denied' | 'in'>('checking');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function check() {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setState('out'); return; }
    const r = await supabase.rpc('is_officer');
    if (r.error) { setErr(r.error.message); setState('out'); return; }
    setState(r.data ? 'in' : 'denied');
  }
  useEffect(() => {
    check();
    const { data } = supabase.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') setState('out'); });
    return () => data.subscription.unsubscribe();
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) setErr(error.message); else { setPassword(''); await check(); }
    setBusy(false);
  }

  if (state === 'in') return <>{children}</>;
  if (state === 'checking') return <div className="center"><p className="muted">Loading…</p></div>;
  return (
    <div className="center">
      {state === 'denied' ? (
        <div>
          <p className="err">This account is not registered as a Van Vibhag officer.</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      ) : (
        <form className="panel" style={{ width: 'min(340px, 100%)', textAlign: 'left' }} onSubmit={signIn}>
          <h2>Van Vibhag sign in</h2>
          <div className="field"><label htmlFor="of-email">Email</label>
            <input id="of-email" className="inp" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field"><label htmlFor="of-pass">Password</label>
            <input id="of-pass" className="inp" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn block" disabled={busy}>{busy ? '…' : 'Sign in'}</button>
        </form>
      )}
    </div>
  );
}
