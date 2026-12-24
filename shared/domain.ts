// Pure derivations and formatting shared by both apps (ported from the mockup).
import type { Tree, TreeUpdate, TreeState, Request, Params, Species } from './types';
import {
  DAY, GRIDS, Grid, LOC, LOCS, nearestLoc,
  windows, batchDate,
} from './reference';

// ---- formatting -----------------------------------------------------------
export const pad = (n: number, l: number) => String(n).padStart(l, '0');
export const ts = (s: string | number | null | undefined) => (s == null ? 0 : new Date(s).getTime());
export const fd = (t: string | number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fds = (t: string | number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
export const daysAgo = (t: string | number) => Math.floor((Date.now() - ts(t)) / DAY);
// Digits only; accepts a pasted +91 or 0 prefix.
export const cleanPhone = (v: string) => {
  let d = v.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
};
// yyyy-mm-dd in local time (toISOString would give the previous day in India).
export const isoDay = (t: number) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2);
};
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

// "1 tree", "2 trees"
export const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// ---- trees ----------------------------------------------------------------
export const lastU = (t: Tree): TreeUpdate =>
  t.updates.length ? t.updates[t.updates.length - 1]
    : { id: '', tree_id: t.id, ts: t.planted_on, height_cm: 0, cond: 'ok', note: '', by: 'dept', photo: null };

export function treeState(t: Tree): TreeState {
  const u = lastU(t);
  if (u.cond === 'dead') return 'dead';
  if (u.cond === 'dying') return 'dying';
  if (u.cond === 'stressed') return 'stressed';
  if (daysAgo(u.ts) > 30) return 'silent';
  return u.cond === 'thriving' ? 'thriving' : 'ok';
}

// ---- demand grid ----------------------------------------------------------
export interface Cell {
  k: string; c: number; r: number; trees: number; n: number; list: Request[];
  lat: number; lng: number; loc: ReturnType<typeof LOC>;
}
export function hotCells(list: Request[], g: Grid = GRIDS.raipur): Cell[] {
  const m: Record<string, Cell> = {};
  list.forEach((q) => {
    const p = { c: Math.floor((q.lng - g.lng0) / g.cell), r: Math.floor((q.lat - g.lat0) / g.cell) };
    if (p.c < 0 || p.r < 0 || p.c >= g.cols || p.r >= g.rows) return;
    const k = p.r + '-' + p.c;
    let o = m[k];
    if (!o) o = m[k] = { k, c: p.c, r: p.r, trees: 0, n: 0, list: [], lat: 0, lng: 0, loc: undefined };
    o.trees += q.total; o.n++; o.list.push(q);
  });
  return Object.keys(m).map((k) => {
    const o = m[k];
    o.lat = g.lat0 + (o.r + 0.5) * g.cell;
    o.lng = g.lng0 + (o.c + 0.5) * g.cell;
    // named after what the citizen chose, so villages show their block
    o.loc = LOC(o.list[0].loc) || nearestLoc(o.lat, o.lng);
    return o;
  }).sort((a, b) => b.trees - a.trees);
}

export function allBatches(reqs: Request[]): string[] {
  const s: Record<string, number> = {};
  reqs.forEach((r) => { s[r.batch] = 1; });
  windows(Date.now(), 2).forEach((b) => { s[b] = 1; });
  return Object.keys(s).sort((a, b) => batchDate(a) - batchDate(b));
}

export const activeReqs = (reqs: Request[]) =>
  reqs.filter((r) => r.status === 'received' || r.status === 'approved' || r.status === 'pit_dug');

export function itemsText(r: Request, spById: (id: string) => Species | undefined, hi?: boolean): string {
  return r.items.map((i) => {
    const s = spById(i.species);
    const nm = s ? (hi ? s.hi : s.en.split(' ')[0]) : i.species;
    return nm + ' ×' + i.qty;
  }).join(', ');
}

// ---- planting plan --------------------------------------------------------
export interface PlanRow { loc: string; sites: number; trees: number; days: number; manure: number; }
export interface PlanMat { sp: Species; need: number; ord: number; cost: number; }
export interface PlanData {
  rs: Request[]; pending: number; trees: number; mats: PlanMat[];
  saplings: number; guards: number; manure: number; ldays: number; labour: number;
  total: number; rows: PlanRow[]; approved: number; pits: number;
}
export function planData(b: string, reqs: Request[], P: Params, spById: (id: string) => Species | undefined): PlanData {
  const rs = reqs.filter((r) => r.batch === b && (r.status === 'approved' || r.status === 'pit_dug'));
  const pending = reqs.filter((r) => r.batch === b && r.status === 'received').length;
  const by: Record<string, number> = {};
  rs.forEach((r) => r.items.forEach((i) => { by[i.species] = (by[i.species] || 0) + i.qty; }));
  const trees = rs.reduce((a, r) => a + r.total, 0);
  const mats: PlanMat[] = Object.keys(by).sort((a, c) => by[c] - by[a]).map((k) => {
    const sp = spById(k)!;
    const ord = Math.ceil(by[k] * (1 + P.buffer / 100));
    return { sp, need: by[k], ord, cost: ord * (sp?.rate ?? 0) };
  });
  const saplings = mats.reduce((a, m) => a + m.cost, 0);
  const guards = trees * P.guard_cost;
  const manure = trees * P.manure_kg * P.manure_rate;
  const perDay = Math.max(1, P.pits_per_day);
  const ldays = Math.ceil(trees / perDay);
  const labour = ldays * P.labour_rate;
  const loc: Record<string, PlanRow> = {};
  rs.forEach((r) => {
    const o = loc[r.loc] || (loc[r.loc] = { loc: r.loc, sites: 0, trees: 0, days: 0, manure: 0 });
    o.sites++; o.trees += r.total;
  });
  const rows = Object.keys(loc).map((k) => {
    const o = loc[k];
    o.days = Math.ceil(o.trees / perDay);
    o.manure = o.trees * P.manure_kg;
    return o;
  }).sort((a, c) => c.trees - a.trees);
  return {
    rs, pending, trees, mats, saplings, guards, manure, ldays, labour,
    total: saplings + guards + manure + labour, rows,
    approved: rs.filter((r) => r.status === 'approved').length,
    pits: rs.filter((r) => r.status === 'pit_dug').length,
  };
}

export function woText(b: string, pd: PlanData, longBatch: (b: string) => string): string {
  const l = [
    'HARIHAR RAIPUR WORK ORDER, ' + longBatch(b),
    'Trees: ' + pd.trees + '  Pits: ' + pd.trees + '  Labour days: ' + pd.ldays, '',
  ];
  pd.rows.forEach((r) => l.push(`${LOC(r.loc)?.en}: ${r.sites} sites, ${r.trees} pits, ${r.days} labour days, ${r.manure} kg manure`));
  l.push('');
  pd.mats.forEach((m) => l.push(`${m.sp.en}: order ${m.ord} (need ${m.need})`));
  return l.join('\n');
}

export function rel(t: number): string {
  const n = Math.round((t - Date.now()) / DAY);
  return n === 0 ? 'today' : n > 0 ? 'in ' + n + ' days' : Math.abs(n) + ' days ago';
}

export { LOC, LOCS };
