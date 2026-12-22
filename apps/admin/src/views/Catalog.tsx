import React, { useState } from 'react';
import { useData, useToast } from '@shared/store';
import { upsertSpecies } from '@shared/api';
import type { Species } from '@shared/types';

const blank = (): Species => ({ id: '', en: '', hi: '', sci: '', use_en: '', use_hi: '', spacing_m: 6, rate: 60, h0: 75, active: true, sort: 99 });

export function Catalog() {
  const { species, reload } = useData();
  const toast = useToast();
  const [edit, setEdit] = useState<Species | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggle(s: Species) { await upsertSpecies({ ...s, active: !s.active }); await reload(); }

  async function save() {
    if (!edit) return;
    if (!edit.id.trim() || !edit.en.trim()) { toast('Id and English name are required'); return; }
    setBusy(true);
    try { await upsertSpecies(edit); toast('Species saved'); setEdit(null); setIsNew(false); await reload(); }
    catch (e: any) { toast(e?.message || 'Could not save'); }
    finally { setBusy(false); }
  }

  const F = (label: string, key: keyof Species, type: 'text' | 'number' = 'text') => (
    <div className="field"><label>{label}</label>
      <input className="inp" type={type} value={String(edit![key] ?? '')}
        onChange={(e) => setEdit({ ...edit!, [key]: type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value })} />
    </div>
  );

  return (
    <>
      <div className="btns" style={{ marginBottom: 14 }}>
        <button className="btn sm" onClick={() => { setEdit(blank()); setIsNew(true); }}>Add species</button>
      </div>

      {edit && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <h2>{isNew ? 'New species' : 'Edit ' + edit.en}</h2>
          <div className="par">
            <div className="field"><label>Id (slug)</label>
              <input className="inp" value={edit.id} disabled={!isNew} onChange={(e) => setEdit({ ...edit, id: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })} />
            </div>
            {F('English name', 'en')}
            {F('Hindi name', 'hi')}
            {F('Scientific name', 'sci')}
            {F('Use (English)', 'use_en')}
            {F('Use (Hindi)', 'use_hi')}
            {F('Spacing (m)', 'spacing_m', 'number')}
            {F('Rate (₹)', 'rate', 'number')}
            {F('Planting height (cm)', 'h0', 'number')}
            {F('Sort order', 'sort', 'number')}
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0 12px' }}>
            <input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} style={{ width: 18, height: 18 }} />
            <span>Active (citizens can choose it)</span>
          </label>
          <div className="btns">
            <button className="btn sm" onClick={save} disabled={busy}>Save</button>
            <button className="btn sm ghost" onClick={() => { setEdit(null); setIsNew(false); }}>Cancel</button>
          </div>
        </div>
      )}

      <div className="scroll">
        <table className="tbl" style={{ minWidth: 640 }}>
          <thead><tr><th>Species</th><th>Hindi</th><th className="num">Spacing</th><th className="num">Rate</th><th className="num">Height</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {species.map((s) => (
              <tr key={s.id}>
                <td><b>{s.en}</b><span className="sub">{s.sci} · {s.use_en}</span></td>
                <td>{s.hi}</td>
                <td className="num">{s.spacing_m} m</td>
                <td className="num">₹{s.rate}</td>
                <td className="num">{s.h0} cm</td>
                <td><span className={'chip ' + (s.active ? 'good' : '')}>{s.active ? 'Active' : 'Hidden'}</span></td>
                <td><div className="btns">
                  <button className="btn sm ghost" onClick={() => { setEdit(s); setIsNew(false); }}>Edit</button>
                  <button className="btn sm ghost" onClick={() => toggle(s)}>{s.active ? 'Hide' : 'Show'}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
