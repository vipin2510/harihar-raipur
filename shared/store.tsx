import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Species, Params, Request, Tree, HelpRequest } from './types';
import { fetchSpecies, fetchParams, fetchRequests, fetchTrees, fetchHelps, fetchPublicStats, createRequest } from './api';
import { supabaseReady, authOn, currentRole, ensureSession } from './supabase';
import { pendingRequests, unqueueRequest, saveCache, loadCache, isNetworkError } from './offline';
import { batchFor } from './reference';
import { deviceId } from './device';

interface Data {
  species: Species[];
  params: Params | null;
  reqs: Request[];
  trees: Tree[];
  helps: HelpRequest[];
  /** City-wide totals for the citizen home screen. */
  stats: { planted: number; season: number };
  /** Applications saved on this phone, not yet sent. */
  pending: number;
  offline: boolean;
  loading: boolean;
  error: string | null;
  ready: boolean;
  spById: (id: string) => Species | undefined;
  /** Refetch everything. Resolves false if the fetch failed. */
  reload: () => Promise<boolean>;
  retry: () => void;
}

const Ctx = createContext<Data | null>(null);

export function DataProvider({ children, includeInactiveSpecies = false }: { children: React.ReactNode; includeInactiveSpecies?: boolean }) {
  const [allSpecies, setSpecies] = useState<Species[]>([]);
  const [params, setParams] = useState<Params | null>(null);
  const [reqs, setReqs] = useState<Request[]>([]);
  const [trees, setTrees] = useState<Tree[]>([]);
  const [helps, setHelps] = useState<HelpRequest[]>([]);
  const [publicStats, setPublicStats] = useState<{ planted: number; season: number } | null>(null);
  const [pending, setPending] = useState(() => pendingRequests().length);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const spMap = useRef<Map<string, Species>>(new Map());
  const seq = useRef(0);
  const loaded = useRef(false);
  // Hidden species stay resolvable by id (existing trees), but aren't offered to citizens.
  const species = includeInactiveSpecies ? allSpecies : allSpecies.filter((s) => s.active);

  const reload = useCallback(async () => {
    if (!supabaseReady) { setLoading(false); setError('config'); return false; }
    const n = ++seq.current;
    try {
      const citizen = currentRole === 'citizen';
      await ensureSession();
      // Send waiting applications first, so they show up in what we fetch.
      if (citizen) {
        for (const r of pendingRequests()) {
          try { await createRequest(r); unqueueRequest(r.id); }
          catch (e) { console.warn('Saved application not sent yet', e); break; }
        }
        setPending(pendingRequests().length);
      }
      const [sp, pa, rq, tr, hp, st] = await Promise.all([
        fetchSpecies(true), fetchParams(), fetchRequests(), fetchTrees(), fetchHelps(),
        citizen && authOn ? fetchPublicStats(batchFor(Date.now())) : Promise.resolve(null),
      ]);
      if (n !== seq.current) return true; // a newer reload supersedes this one
      spMap.current = new Map(sp.map((s) => [s.id, s]));
      setSpecies(sp); setParams(pa); setReqs(rq); setTrees(tr); setHelps(hp); setPublicStats(st);
      loaded.current = true; setError(null); setOffline(false);
      if (citizen) {
        // only this phone's rows: other people's details are not kept on the device
        const mine = <T extends { device_id: string | null }>(l: T[]) => l.filter((x) => x.device_id === deviceId());
        saveCache({ sp, pa, rq: mine(rq), tr: mine(tr).map((t) => ({ ...t, updates: t.updates.map((u) => ({ ...u, photo: null })) })), hp: mine(hp).map((h) => ({ ...h, photo: null })) });
      }
      return true;
    } catch (e: any) {
      // A failed refresh must not replace an already working screen with an error page.
      if (n === seq.current && isNetworkError(e)) setOffline(true);
      if (n === seq.current && !loaded.current) {
        const c = currentRole === 'citizen' && isNetworkError(e) ? loadCache<any>() : null;
        if (c) {
          spMap.current = new Map((c.sp as Species[]).map((s) => [s.id, s]));
          setSpecies(c.sp); setParams(c.pa); setReqs(c.rq); setTrees(c.tr); setHelps(c.hp);
          loaded.current = true;
        } else setError(e?.message || 'Could not load data');
      }
      setPending(pendingRequests().length);
      return false;
    } finally {
      if (n === seq.current) setLoading(false);
    }
  }, []);

  const retry = useCallback(() => { setLoading(true); setError(null); reload(); }, [reload]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    const down = () => setOffline(true);
    window.addEventListener('online', reload);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', reload); window.removeEventListener('offline', down); };
  }, [reload]);

  const stats = publicStats ?? { planted: trees.length, season: reqs.filter((r) => r.batch === batchFor(Date.now())).length };

  const spById = useCallback((id: string) => spMap.current.get(id), []);

  return (
    <Ctx.Provider value={{ species, params, reqs, trees, helps, stats, pending, offline, loading, error, ready: supabaseReady, spById, reload, retry }}>
      {children}
    </Ctx.Provider>
  );
}

export function useData(): Data {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData must be used within DataProvider');
  return v;
}

// --- toast ----------------------------------------------------------------
const ToastCtx = createContext<(m: string) => void>(() => {});
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const toast = useCallback((m: string) => {
    setMsg(m); setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className={'toast' + (on ? ' on' : '')} role="status" aria-live="polite">{msg}</div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// --- writes ---------------------------------------------------------------
export function errorText(e: any, hi?: boolean): string {
  if (!navigator.onLine || /fetch|network/i.test(e?.message || '')) {
    return hi ? 'इंटरनेट नहीं है। कनेक्शन जाँचकर फिर कोशिश करें।' : 'No internet. Check your connection and try again.';
  }
  return hi ? 'सहेजा नहीं जा सका। फिर कोशिश करें।' : e?.message || 'Could not save. Please try again.';
}

// Runs a write, then refreshes. Reports failures and ignores double taps.
export function useAction(hi?: boolean) {
  const toast = useToast();
  const { reload } = useData();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const run = useCallback(async (write: () => Promise<unknown>, okMsg?: string): Promise<boolean> => {
    if (lock.current) return false;
    lock.current = true; setBusy(true);
    try {
      await write();
      const fresh = await reload();
      if (!fresh) toast(hi ? 'सहेजा गया, पर स्क्रीन ताज़ा नहीं हो सकी।' : 'Saved, but the screen could not refresh.');
      else if (okMsg) toast(okMsg);
      return true;
    } catch (e) {
      toast(errorText(e, hi));
      await reload(); // show whatever did get saved
      return false;
    } finally {
      lock.current = false; setBusy(false);
    }
  }, [hi, reload, toast]);
  return { busy, run };
}

export function LoadError({ message, hi }: { message: string; hi?: boolean }) {
  const { retry } = useData();
  return (
    <div className="center">
      <div role="alert">
        <p className="err">{hi ? 'जानकारी लोड नहीं हो सकी।' : 'Could not load data.'}</p>
        <p className="tiny">{message}</p>
        <button className="btn" onClick={retry}>{hi ? 'फिर कोशिश करें' : 'Try again'}</button>
      </div>
    </div>
  );
}

export function ConfigNeeded() {
  return (
    <div className="center">
      <div>
        <h2 style={{ fontSize: 22, marginBottom: 8 }}>Supabase not configured</h2>
        <p className="muted" style={{ maxWidth: '40ch', margin: '0 auto' }}>
          Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in this app's
          <code> .env</code> file, then run the SQL in <code>supabase/schema.sql</code> and expose the
          <code> harihar</code> schema in your project's API settings.
        </p>
      </div>
    </div>
  );
}
