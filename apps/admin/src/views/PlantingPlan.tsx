import React, { useEffect, useState } from 'react';
import { useData, useToast, useAction, errorText } from '@shared/store';
import { planData, woText, inr, allBatches, isoDay, count } from '@shared/domain';
import { batchDate, longBatch, nextWindow, DAY } from '@shared/reference';
import { saveParams, bulkSetStatus, plantBatch } from '@shared/api';
import { Icon } from '@shared/components/ui';
import { Boxes, Fold } from '../ui';
import { useL } from '../lang';
import type { Params } from '@shared/types';

const PARAM_FIELDS: [keyof Params, string, string][] = [
  ['buffer', 'Extra saplings %', 'अतिरिक्त पौधे %'], ['pits_per_day', 'Pits per worker per day', 'एक मज़दूर के रोज़ के गड्ढे'],
  ['manure_kg', 'Manure per tree (kg)', 'प्रति पेड़ खाद (किलो)'], ['manure_rate', 'Manure price (₹/kg)', 'खाद का भाव (₹/किलो)'],
  ['guard_cost', 'Tree guard price (₹)', 'ट्री-गार्ड का भाव (₹)'], ['labour_rate', 'Wage per day (₹)', 'मज़दूरी (₹/दिन)'],
];
const TIMELINE: [string, string, number, number?][] = [
  ['Order saplings', 'पौधे मँगाएँ', -75], ['Mark pit spots', 'गड्ढों की जगह चिह्नित करें', -45],
  ['Dig pits', 'गड्ढे खोदें', -21, -8], ['Fill manure and soil', 'खाद-मिट्टी भरें', -7, -1],
  ['Planting day', 'रोपण का दिन', 0], ['First watering', 'पहली सिंचाई', 1, 7], ['First citizen update', 'नागरिक की पहली खबर', 30],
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
  const { tx, hi, nm, loc, short, date, batch: batchName } = useL();
  const [batch, setBatch] = useState(nextWindow(Date.now()));
  const [planDate, setPlanDate] = useState<Record<string, number>>({});
  const [confirm, setConfirm] = useState(false);
  const { busy, run } = useAction(hi);
  const p = params;
  if (!p) return <p className="muted">{tx('Loading…', 'लोड हो रहा है…')}</p>;

  const pd = planData(batch, reqs, p, spById);
  const T0 = planDate[batch] || batchDate(batch);
  const batches = allBatches(reqs).filter((x) => batchDate(x) > Date.now() - 60 * DAY || reqs.some((r) => r.batch === x && r.status !== 'planted' && r.status !== 'rejected'));
  const toPlant = pd.rs.reduce((a, r) => a + r.total, 0);

  async function setParam(k: keyof Params, v: number) {
    try { await saveParams({ [k]: v }); await reload(); return true; }
    catch (e) { toast(errorText(e, hi)); return false; }
  }
  const idsWith = (s: string) => reqs.filter((r) => r.batch === batch && r.status === s).map((r) => r.id);
  const approvePending = () => run(() => bulkSetStatus(idsWith('received'), 'approved'));
  const pitsDug = () => run(() => bulkSetStatus(idsWith('approved'), 'pit_dug'), tx('Citizens can now see “Pit dug”', 'नागरिकों को अब “गड्ढा तैयार” दिखेगा'));
  async function plant() {
    const done = tx(`${count(toPlant, 'tree')} added to the tree list`, `${toPlant} पेड़ सूची में जुड़े`);
    if (await run(() => plantBatch(pd.rs, spById), done)) setConfirm(false);
  }
  const order = hi ? [
    'हरिहर रायपुर कार्य आदेश, ' + batchName(batch),
    `पेड़: ${pd.trees}  गड्ढे: ${pd.trees}  मज़दूर दिन: ${pd.ldays}`, '',
    ...pd.rows.map((r) => `${loc(r.loc)}: ${r.sites} जगह, ${r.trees} गड्ढे, ${r.days} मज़दूर दिन, ${r.manure} किलो खाद`), '',
    ...pd.mats.map((m) => `${m.sp.hi}: ${m.ord} मँगाएँ (ज़रूरत ${m.need})`),
  ].join('\n') : woText(batch, pd, longBatch);
  function copyWO() {
    const blocked = tx('Could not copy. Read it below.', 'कॉपी नहीं हो सका। नीचे पढ़ें।');
    try { navigator.clipboard.writeText(order).then(() => toast(tx('Copied', 'कॉपी हो गया')), () => toast(blocked)); }
    catch { toast(blocked); }
  }

  // the three jobs, in order: [icon, label, how many, what the number counts, action]
  const steps: [string, string, number, string, () => void][] = [
    ['check', tx('Approve requests', 'आवेदन स्वीकार करें'), pd.pending, tx(pd.pending === 1 ? 'request' : 'requests', 'आवेदन'), approvePending],
    ['pit', tx('Pits are dug', 'गड्ढे खुद गए'), pd.approved, tx(pd.approved === 1 ? 'place' : 'places', 'जगह'), pitsDug],
    ['tree', tx('Trees are planted', 'पेड़ लग गए'), toPlant, tx(toPlant === 1 ? 'tree' : 'trees', 'पेड़'), () => setConfirm(true)],
  ];

  return (
    <>
      <div className="tabs">
        {batches.map((x) => <button key={x} className={x === batch ? 'on' : ''} onClick={() => { setBatch(x); setConfirm(false); }}>{batchName(x)}</button>)}
      </div>

      <Boxes items={[
        ['trees', 'tree', tx('Trees', 'पेड़'), pd.trees],
        ['days', 'user', tx('Worker days', 'मज़दूर दिन'), pd.ldays],
        ['manure', 'drop', tx('Manure (kg)', 'खाद (किलो)'), (pd.trees * p.manure_kg).toLocaleString('en-IN')],
        ['cost', 'rupee', tx('Cost', 'खर्च'), inr(pd.total)],
      ]} />

      <div className="stepcards">
        {steps.map(([icon, label, n, unit, act], i) => (
          <button key={icon} disabled={busy || !n} onClick={act}>
            <i><Icon name={icon} /></i>
            <span><small>{tx('Step', 'कदम')} {i + 1}</small><b>{label}</b></span>
            <strong>{n}<small>{unit}</small></strong>
          </button>
        ))}
      </div>
      {confirm && (
        <div className="nudge">
          <b>{tx(`Have ${count(toPlant, 'tree')} been planted?`, `क्या ${toPlant} पेड़ लग गए हैं?`)}</b>
          <div className="nav2">
            <button className="btn" disabled={busy} onClick={plant}>✓ {tx('Yes', 'हाँ')}</button>
            <button className="btn ghost" onClick={() => setConfirm(false)}>{tx('No', 'नहीं')}</button>
          </div>
        </div>
      )}

      <Fold icon="tree" title={tx('Saplings to order', 'मँगाने वाले पौधे')}>
        {pd.mats.length ? (
          <ul className="list">
            {pd.mats.map((m) => <li key={m.sp.id}><span><b>{nm(m.sp)}</b></span><span><b>{m.ord}</b> · {inr(m.cost)}</span></li>)}
          </ul>
        ) : <p className="muted">{tx('Approve requests first.', 'पहले आवेदन स्वीकार करें।')}</p>}
      </Fold>

      <Fold icon="pin" title={tx('Work in each area', 'किस इलाके में क्या काम')}>
        {pd.rows.length ? (
          <>
            <ul className="list">
              {pd.rows.map((r) => <li key={r.loc}><span><b>{loc(r.loc)}</b></span><span>{tx(`${count(r.trees, 'pit')}, ${count(r.days, 'worker day')}`, `${r.trees} गड्ढे, ${r.days} मज़दूर दिन`)}</span></li>)}
            </ul>
            <button className="btn block ghost" onClick={copyWO}>{tx('Copy work order', 'कार्य आदेश कॉपी करें')}</button>
            <textarea className="wo txa" readOnly value={order} aria-label={tx('Work order', 'कार्य आदेश')} />
          </>
        ) : <p className="muted">{tx('No work yet.', 'अभी कोई काम नहीं।')}</p>}
      </Fold>

      <Fold icon="calendar" title={tx('Dates', 'तारीखें')}>
        <ul className="list">
          {TIMELINE.map(([en, h, from, to]) => {
            const a = T0 + from * DAY, z = to != null ? T0 + to * DAY : null;
            return <li key={en}><span>{tx(en, h)}</span><b>{z ? short(a) + ' – ' + short(z) : short(a)}</b></li>;
          })}
        </ul>
      </Fold>

      <Fold icon="edit" title={tx('Change date and prices', 'तारीख और भाव बदलें')}>
        <div className="par">
          <div className="field"><label htmlFor="pp-date">{tx('Planting date', 'रोपण की तारीख')}</label>
            <input id="pp-date" className="inp" type="date" value={isoDay(T0)}
              onChange={(e) => { if (e.target.value) { const [y, m, d] = e.target.value.split('-').map(Number); setPlanDate({ ...planDate, [batch]: new Date(y, m - 1, d).getTime() }); } }} />
          </div>
          {PARAM_FIELDS.map(([k, en, h]) => (
            <div className="field" key={k}><label htmlFor={'pp-' + k}>{tx(en, h)}</label>
              <ParamInput id={'pp-' + k} value={p[k]} min={k === 'pits_per_day' ? 1 : 0} onSave={(v) => setParam(k, v)} />
            </div>
          ))}
        </div>
        <p className="tiny">{tx(`Planting date: ${date(T0)}. Pit size: 60 × 60 × 60 cm.`, `रोपण की तारीख: ${date(T0)}। गड्ढा: 60 × 60 × 60 सेमी।`)}</p>
      </Fold>
    </>
  );
}
