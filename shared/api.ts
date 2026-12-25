import { supabase, authOn, ensureSession } from './supabase';
import { newId } from './offline';
import type { Request, Tree, HelpRequest, Params, Species, ReqItem, ReqStatus } from './types';
import { batchFor } from './reference';

// Supabase returns at most 1000 rows per call, so read in pages.
const PAGE = 1000;
async function allRows(query: () => any): Promise<any[]> {
  const out: any[] = [];
  for (;;) {
    const { data, error } = await query().range(out.length, out.length + PAGE - 1);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < PAGE) return out;
  }
}

// Limits a query to one phone's rows. Without login this keeps other people's
// names and numbers off the screen and the device; it is not access control.
const own = (q: any, device?: string) => (device ? q.eq('device_id', device) : q);

// ---------------------------------------------------------------------------
// photos
// ---------------------------------------------------------------------------
export const BUCKET = 'harihar-photos';
export const STORED = 'storage:';
// With login on, photos go to private storage and the row keeps only the path.
async function storePhoto(photo: string | null): Promise<string | null> {
  if (!photo || !authOn) return photo;
  const { data } = await supabase.auth.getSession();
  const path = `${data.session!.user.id}/${newId()}.jpg`;
  const bytes = Uint8Array.from(atob(photo.split(',')[1]), (c) => c.charCodeAt(0));
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: 'image/jpeg' });
  if (error) throw error;
  return STORED + path;
}

export async function fetchPublicStats(batch: string): Promise<{ planted: number; season: number }> {
  if (!authOn) { // no login: count the rows without downloading them
    const [t, r] = await Promise.all([
      supabase.from('trees').select('id', { count: 'exact', head: true }),
      supabase.from('requests').select('id', { count: 'exact', head: true }).eq('batch', batch),
    ]);
    if (t.error || r.error) throw t.error || r.error;
    return { planted: t.count ?? 0, season: r.count ?? 0 };
  }
  const { data, error } = await supabase.rpc('public_stats', { p_batch: batch });
  if (error) throw error;
  return data as { planted: number; season: number };
}

// ---------------------------------------------------------------------------
// reference: species + planning params
// ---------------------------------------------------------------------------
export async function fetchSpecies(all = false): Promise<Species[]> {
  let q = supabase.from('species').select('*').order('sort');
  if (!all) q = q.eq('active', true);
  const { data, error } = await q;
  if (error) throw error;
  return data as Species[];
}

export async function fetchParams(): Promise<Params> {
  const { data, error } = await supabase.from('params').select('*').eq('id', 1).single();
  if (error) throw error;
  const p = data as Record<string, number>;
  return {
    buffer: p.buffer, pits_per_day: p.pits_per_day, manure_kg: p.manure_kg,
    manure_rate: p.manure_rate, guard_cost: p.guard_cost, labour_rate: p.labour_rate,
  };
}

export async function saveParams(p: Partial<Params>): Promise<void> {
  const { error } = await supabase.from('params').update(p).eq('id', 1);
  if (error) throw error;
}

export async function upsertSpecies(s: Partial<Species> & { id: string }): Promise<void> {
  const { error } = await supabase.from('species').upsert(s);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// requests (with their items)
// ---------------------------------------------------------------------------
function shapeRequest(row: any): Request {
  const items: ReqItem[] = (row.request_items || []).map((i: any) => ({ species: i.species, qty: i.qty }));
  const { request_items, ...rest } = row;
  return { ...rest, items } as Request;
}

export async function fetchRequests(device?: string): Promise<Request[]> {
  const data = await allRows(() => own(supabase
    .from('requests')
    .select('*, request_items(species, qty)'), device)
    .order('created_at', { ascending: false }).order('id'));
  return data.map(shapeRequest);
}

export interface NewRequest {
  id: string; // made on the phone, so resending can't create a second application
  name: string; phone: string; loc: string; site: string; space: string;
  addr: string; lat: number; lng: number; items: ReqItem[]; device_id: string;
}
export async function createRequest(n: NewRequest): Promise<Request> {
  await ensureSession();
  const total = n.items.reduce((a, b) => a + b.qty, 0);
  let { data, error } = await supabase.from('requests').insert({
    id: n.id,
    name: n.name, phone: n.phone, loc: n.loc, site: n.site, space: n.space,
    addr: n.addr, lat: n.lat, lng: n.lng, total,
    batch: batchFor(Date.now()), status: 'received', device_id: n.device_id,
  }).select('*').single();
  const resent = error?.code === '23505'; // already saved, reply was lost
  if (resent) ({ data, error } = await supabase.from('requests').select('*').eq('id', n.id).single());
  if (error) throw error;
  const req = data as any;
  if (resent) {
    const have = await supabase.from('request_items').select('id').eq('request_id', req.id);
    if (have.error) throw have.error;
    if (have.data.length) return { ...req, items: n.items } as Request;
  }
  const rows = n.items.map((i) => ({ request_id: req.id, species: i.species, qty: i.qty }));
  const { error: e2 } = await supabase.from('request_items').insert(rows);
  if (e2) {
    // Don't leave an application with no tree behind.
    await supabase.from('requests').delete().eq('id', req.id);
    throw e2;
  }
  return { ...req, items: n.items } as Request;
}

export async function setRequestStatus(id: string, status: ReqStatus): Promise<void> {
  const patch: Record<string, unknown> = { status };
  if (status === 'approved') patch.approved_on = new Date().toISOString();
  const { error } = await supabase.from('requests').update(patch).eq('id', id);
  if (error) throw error;
}

export async function setRequestBatch(id: string, batch: string): Promise<void> {
  const { error } = await supabase.from('requests').update({ batch }).eq('id', id);
  if (error) throw error;
}

export async function bulkSetStatus(ids: string[], status: ReqStatus): Promise<void> {
  if (!ids.length) return;
  const patch: Record<string, unknown> = { status };
  if (status === 'approved') patch.approved_on = new Date().toISOString();
  const { error } = await supabase.from('requests').update(patch).in('id', ids);
  if (error) throw error;
}

// Mark a whole batch planted: flip rows and materialise tree records.
export async function plantBatch(reqs: Request[], spById: (id: string) => Species | undefined): Promise<number> {
  const now = new Date().toISOString();
  const toPlant = reqs.filter((r) => r.status === 'approved' || r.status === 'pit_dug');
  let count = 0;
  for (const r of toPlant) {
    // Trees first, status last: a failure leaves the request retryable, and the
    // lookup stops a retry from creating the same trees twice.
    const found = await supabase.from('trees').select('id, species, tree_updates(id)').eq('request_id', r.id);
    if (found.error) throw found.error;
    let trees: any[] = found.data || [];
    const treeRows: any[] = [];
    r.items.forEach((it) => {
      const sp = spById(it.species);
      for (let q = 0; q < it.qty; q++) {
        treeRows.push({
          request_id: r.id, species: it.species, loc: r.loc,
          lat: r.lat + (Math.random() - 0.5) * 0.0016,
          lng: r.lng + (Math.random() - 0.5) * 0.0016,
          owner: r.name, device_id: r.device_id, planted_on: now,
        });
      }
      count += it.qty;
    });
    if (!trees.length && treeRows.length) {
      const { data, error } = await supabase.from('trees').insert(treeRows).select('id, species');
      if (error) throw error;
      trees = data || [];
    }
    const ups = trees.filter((t) => !t.tree_updates?.length).map((t) => ({
      tree_id: t.id, ts: now,
      height_cm: spById(t.species)?.h0 ?? 75,
      cond: 'ok', note: 'Planted by Van Vibhag crew', by: 'dept',
    }));
    if (ups.length) {
      const { error } = await supabase.from('tree_updates').insert(ups);
      if (error) throw error;
    }
    const { error } = await supabase.from('requests').update({ status: 'planted', planted_on: now }).eq('id', r.id);
    if (error) throw error;
  }
  return count;
}

// ---------------------------------------------------------------------------
// trees (with their update log)
// ---------------------------------------------------------------------------
function shapeTree(row: any): Tree {
  const updates = (row.tree_updates || []).slice().sort((a: any, b: any) => +new Date(a.ts) - +new Date(b.ts));
  const { tree_updates, ...rest } = row;
  return { ...rest, updates } as Tree;
}

export async function fetchTrees(device?: string): Promise<Tree[]> {
  const data = await allRows(() => own(supabase
    .from('trees')
    .select('*, tree_updates(id, tree_id, ts, height_cm, cond, note, by, photo)'), device)
    .order('planted_on', { ascending: false }).order('id'));
  return data.map(shapeTree);
}

export async function addUpdate(
  treeId: string, height_cm: number, cond: string, note: string, photo: string | null, by = 'citizen',
): Promise<void> {
  const { error } = await supabase.from('tree_updates').insert({
    tree_id: treeId, height_cm, cond, note, photo: await storePhoto(photo), by, ts: new Date().toISOString(),
  });
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// help requests
// ---------------------------------------------------------------------------
export async function fetchHelps(device?: string): Promise<HelpRequest[]> {
  return await allRows(() => own(supabase
    .from('help_requests').select('*'), device).order('created_at', { ascending: false }).order('id')) as HelpRequest[];
}

export interface NewHelp {
  tree_id: string; type: string; note: string; photo: string | null;
  urgent: boolean; phone: string; device_id: string;
}
export async function createHelp(n: NewHelp): Promise<HelpRequest> {
  const { data, error } = await supabase.from('help_requests').insert({
    tree_id: n.tree_id, type: n.type, note: n.note, photo: await storePhoto(n.photo),
    urgent: n.urgent, phone: n.phone, status: 'open', device_id: n.device_id,
  }).select('*').single();
  if (error) throw error;
  return data as HelpRequest;
}

export async function assignHelp(id: string, assignee: string | null): Promise<void> {
  const { error } = await supabase.from('help_requests')
    .update({ assignee, status: assignee ? 'assigned' : 'open' }).eq('id', id);
  if (error) throw error;
}

export async function resolveHelp(id: string, note: string, fallbackCrew: string): Promise<void> {
  const { data: cur } = await supabase.from('help_requests').select('assignee').eq('id', id).single();
  const { error } = await supabase.from('help_requests').update({
    status: 'resolved', resolved_on: new Date().toISOString(),
    resolved_note: note || 'Done by crew',
    assignee: (cur as any)?.assignee || fallbackCrew,
  }).eq('id', id);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// department accounts (Super Admin only; the Edge Function checks that)
// ---------------------------------------------------------------------------
export async function staffAdmin(body: Record<string, unknown>): Promise<any> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (!error) return data;
  const detail = await (error as any).context?.json?.().catch(() => null);
  throw new Error(detail?.error || 'Account service is not reachable. Is the admin-users function deployed?');
}
