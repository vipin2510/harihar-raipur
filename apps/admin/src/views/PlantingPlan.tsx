import React, { useEffect, useState } from 'react';
import { useData, useToast, useAction, errorText } from '@shared/store';
import { planData, woText, inr, fd, fds, rel, allBatches, isoDay } from '@shared/domain';
import { batchDate, longBatch, nextWindow, DAY, LOC } from '@shared/reference';
import { saveParams, bulkSetStatus, plantBatch } from '@shared/api';
import type { Params } from '@shared/types';

const PARAM_FIELDS: [keyof Params, string][] = [
  ['buffer', 'Sapling buffer %'], ['pits_per_day', 'Pits per labourer per day'],
  ['manure_kg', 'Manure per tree (kg)'], ['manure_rate', 'Manure rate (₹/kg)'],
  ['guard_cost', 'Tree guard (₹ each)'], ['labour_rate', 'Labour (₹/day)'],
];
const TIMELINE: [string, number, number?][] = [
  ['Order saplings from nursery', -75], ['Survey sites and mark pits', -45],
  ['Dig pits', -21, -8], ['Fill pits with manure and soil', -7, -1],
  ['Planting day', 0], ['First watering round', 1, 7], ['First citizen update due', 30],
];

// Saves when the field is left, so typing isn't interrupted or saved half-done.
function ParamInput({ id, value, min, onSave }: { id: string; value: number; min: number; onSave: (v: number) => Promise<boolean> }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  async function commit() {
    const n = Math.round(Number(draft));
    if (draft.trim() === '' || !Number.isFinite(n) || n < min) { setDraft(String(value)); return; }
    setDraft(String(n));
    if (n !== value && !(await onSave(n))) setDraft(String(value));
  }
  return (
    <input id={id} className="inp" type="number" inputMode="numeric" min={min} value={draft}
      onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
  );
}

export function PlantingPlan() {
  const { reqs, params, spById, reload } = useData();
  const toast = useToast();
  const [batch, setBatch] = useState(nextWindow(Date.now()));
  const [planDate, setPlanDate] = useState<Record<string, number>>({});
  const [confirm, setConfirm] = useState(false);
  const { busy, run } = useAction();
  const p = params;
  if (!p) return <p className="muted">Loading…</p>;

  const pd = planData(batch, reqs, p, spById);
  const T0 = planDate[batch] || batchDate(batch);
  const batches = allBatches(reqs).filter((x) => batchDate(x) > Date.now() - 60 * DAY || reqs.some((r) => r.batch === x && r.status !== 'planted' && r.status !== 'rejected'));

  async function setParam(k: keyof Params, v: number) {
    try { await saveParams({ [k]: v }); await reload(); return true; }
    catch (e) { toast(errorText(e)); return false; }
  }
  const idsWith = (s: string) => reqs.filter((r) => r.batch === batch && r.status === s).map((r) => r.id);
  const approvePending = () => run(() => bulkSetStatus(idsWith('received'), 'approved'));
  const pitsDug = () => run(() => bulkSetStatus(idsWith('approved'), 'pit_dug'), 'Citizens can now see “Pit dug”');
  async function plant() {
    const n = pd.rs.reduce((a, r) => a + r.total, 0);
    if (await run(() => plantBatch(pd.rs, spById), n + ' trees now under monitoring')) setConfirm(false);
  }
  function copyWO() {
    const tx = woText(batch, pd, longBatch);
    try { navigator.clipboard.writeText(tx).then(() => toast('Work order copied'), () => toast('Copy blocked. Use the text below.')); }
    catch { toast('Copy blocked. Use the text below.'); }
  }

  return (
    <>
      <div className="tabs">
        {batches.map((x) => <button key={x} className={x === batch ? 'on' : ''} onClick={() => { setBatch(x); setConfirm(false); }}>{longBatch(x)}</button>)}
      </div>

      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="par">
          <div className="field"><label htmlFor="pp-date">Planting target date</label>
            <input id="pp-date" className="inp" type="date" value={isoDay(T0)}
              onChange={(e) => { if (e.target.value) { const [y, m, d] = e.target.value.split('-').map(Number); setPlanDate({ ...planDate, [batch]: new Date(y, m - 1, d).getTime() }); } }} />
          </div>
          {PARAM_FIELDS.map(([k, label]) => (
            <div className="field" key={k}><label htmlFor={'pp-' + k}>{label}</label>
              <ParamInput id={'pp-' + k} value={p[k]} min={k === 'pits_per_day' ? 1 : 0} onSave={(v) => setParam(k, v)} />
            </div>
          ))}
        </div>
        <div className="tiny" style={{ marginTop: 8 }}>Rates are indicative planning values. Replace with the department rate schedule. Standard pit: 60 × 60 × 60 cm.</div>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Trees to plant</span><b>{pd.trees}</b><small>{pd.rs.length} approved sites</small></div>
        <div className="kpi"><span>Pits to dig</span><b>{pd.trees}</b><small>{pd.ldays} labour days</small></div>
        <div className="kpi"><span>Manure</span><b>{(pd.trees * p.manure_kg).toLocaleString('en-IN')} kg</b><small>{p.manure_kg} kg per tree</small></div>
        <div className="kpi"><span>Estimated cost</span><b>{inr(pd.total)}</b><small>saplings, guards, manure, labour</small></div>
        <div className="kpi"><span>Waiting for approval</span><b>{pd.pending}</b><small>not in this plan yet</small></div>
      </div>

      <div className="btns" style={{ marginBottom: 6 }}>
        <button className="btn sm" disabled={busy || !pd.pending} onClick={approvePending}>Approve {pd.pending} pending</button>
        <button className="btn sm" disabled={busy || !pd.approved} onClick={pitsDug}>Mark {pd.approved} sites pits dug</button>
        {confirm ? <>
          <button className="btn sm warn" disabled={busy} onClick={plant}>Confirm: create {pd.rs.reduce((a, r) => a + r.total, 0)} tree records</button>
          <button className="btn sm ghost" onClick={() => setConfirm(false)}>Cancel</button>
        </> : <button className="btn sm" disabled={!pd.rs.length} onClick={() => setConfirm(true)}>Mark batch planted</button>}
      </div>
      <div className="tiny">Marking planted turns approved sites into monitored trees. Citizens see the change in their app.</div>

      <div className="grid2 sec">
        <div>
          <h2 style={{ fontSize: 17, marginBottom: 10 }}>Sapling order</h2>
          <div className="scroll">
            <table className="tbl" style={{ minWidth: 420 }}>
              <thead><tr><th>Species</th><th className="num">Needed</th><th className="num">Order</th><th className="num">Cost</th></tr></thead>
              <tbody>
                {pd.mats.length ? <>
                  {pd.mats.map((m) => (
                    <tr key={m.sp.id}><td>{m.sp.en}<span className="sub">{m.sp.sci}</span></td><td className="num">{m.need}</td><td className="num">{m.ord}</td><td className="num">{inr(m.cost)}</td></tr>
                  ))}
                  <tr><td><b>Total</b></td><td className="num">{pd.trees}</td><td className="num"><b>{pd.mats.reduce((a, m) => a + m.ord, 0)}</b></td><td className="num"><b>{inr(pd.saplings)}</b></td></tr>
                </> : <tr><td colSpan={4} className="muted">No approved requests in this window.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h2 style={{ fontSize: 17, marginBottom: 10 }}>Timeline from {fd(T0)}</h2>
          <ul className="ms">
            {TIMELINE.map((m, i) => {
              const a = T0 + m[1] * DAY, z = m[2] != null ? T0 + m[2] * DAY : null;
              const lab = z ? fds(a) + ' to ' + fds(z) : fds(a);
              return <li key={i}><b>{lab}</b><span>{m[0]}</span><span className="tiny">{rel(z || a)}</span></li>;
            })}
          </ul>
        </div>
      </div>

      <div className="sec">
        <h2>Work orders by locality</h2>
        <div className="scroll">
          <table className="tbl" style={{ minWidth: 560 }}>
            <thead><tr><th>Locality</th><th className="num">Sites</th><th className="num">Pits</th><th className="num">Labour days</th><th className="num">Manure (kg)</th><th className="num">Guards</th></tr></thead>
            <tbody>
              {pd.rows.length ? pd.rows.map((r) => (
                <tr key={r.loc}><td>{LOC(r.loc)?.en}</td><td className="num">{r.sites}</td><td className="num">{r.trees}</td><td className="num">{r.days}</td><td className="num">{r.manure}</td><td className="num">{r.trees}</td></tr>
              )) : <tr><td colSpan={6} className="muted">Nothing to plan yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="btns" style={{ marginTop: 10 }}>
          <button className="btn sm ghost" disabled={!pd.rows.length} onClick={copyWO}>Copy work order text</button>
        </div>
        <details style={{ marginTop: 8 }}>
          <summary className="tiny" style={{ cursor: 'pointer' }}>Work order text</summary>
          <textarea className="wo txa" readOnly value={woText(batch, pd, longBatch)} />
        </details>
      </div>
    </>
  );
}
