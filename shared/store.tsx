import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Species, Params, Request, Tree, HelpRequest } from './types';
import { fetchSpecies, fetchParams, fetchRequests, fetchTrees, fetchHelps } from './api';
import { supabaseReady } from './supabase';

interface Data {
  species: Species[];
  params: Params | null;
  reqs: Request[];
  trees: Tree[];
  helps: HelpRequest[];
  loading: boolean;
  error: string | null;
  ready: boolean;
  spById: (id: string) => Species | undefined;
  reload: () => Promise<void>;
}

const Ctx = createContext<Data | null>(null);

export function DataProvider({ children, includeInactiveSpecies = false }: { children: React.ReactNode; includeInactiveSpecies?: boolean }) {
  const [species, setSpecies] = useState<Species[]>([]);
  const [params, setParams] = useState<Params | null>(null);
  const [reqs, setReqs] = useState<Request[]>([]);
  const [trees, setTrees] = useState<Tree[]>([]);
  const [helps, setHelps] = useState<HelpRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const spMap = useRef<Map<string, Species>>(new Map());

  const reload = useCallback(async () => {
    if (!supabaseReady) { setLoading(false); setError('config'); return; }
    try {
      setError(null);
      const [sp, pa, rq, tr, hp] = await Promise.all([
        fetchSpecies(includeInactiveSpecies), fetchParams(), fetchRequests(), fetchTrees(), fetchHelps(),
      ]);
      spMap.current = new Map(sp.map((s) => [s.id, s]));
      setSpecies(sp); setParams(pa); setReqs(rq); setTrees(tr); setHelps(hp);
    } catch (e: any) {
      setError(e?.message || 'Could not load data');
    } finally {
      setLoading(false);
    }
  }, [includeInactiveSpecies]);

  useEffect(() => { reload(); }, [reload]);

  const spById = useCallback((id: string) => spMap.current.get(id), []);

  return (
    <Ctx.Provider value={{ species, params, reqs, trees, helps, loading, error, ready: supabaseReady, spById, reload }}>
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
