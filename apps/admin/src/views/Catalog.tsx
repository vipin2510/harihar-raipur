import React, { useState } from 'react';
import { useData, useToast, useAction } from '@shared/store';
import { upsertSpecies } from '@shared/api';
import type { Species } from '@shared/types';
import { useL } from '../lang';
import { Icon } from '@shared/components/ui';
import { TreePhoto } from '@shared/components/TreePhoto';

const blank = (): Species => ({ id: '', en: '', hi: '', sci: '', use_en: '', use_hi: '', spacing_m: 6, rate: 60, h0: 75, active: true, sort: 99 });

export function Catalog() {
  const { species } = useData();
  const { tx, hi, nm } = useL();
  const { busy, run } = useAction(hi);
  const toast = useToast();
  const [edit, setEdit] = useState<Species | null>(null);
  const [isNew, setIsNew] = useState(false);

  const toggle = (s: Species) => run(() => upsertSpecies({ ...s, active: !s.active }));

  async function save() {
    if (!edit) return;
    if (!edit.id.trim() || !edit.en.trim()) { toast(tx('Id and English name are required', 'Id और अंग्रेज़ी नाम ज़रूरी हैं')); return; }
    // Saving is an upsert, so a reused id would silently overwrite that species.
    if (isNew && species.some((s) => s.id === edit.id)) { toast(tx('That id already exists. Choose another.', 'यह id पहले से है। दूसरी चुनें।')); return; }
    const int = (v: number, min: number) => Math.max(min, Math.round(v));
    const clean = {
      ...edit, hi: edit.hi.trim() || edit.en.trim(),
      spacing_m: int(edit.spacing_m, 1), rate: int(edit.rate, 0), h0: int(edit.h0, 1), sort: int(edit.sort, 0),
    };
    if (await run(() => upsertSpecies(clean), tx('Saved', 'सहेजा गया'))) { setEdit(null); setIsNew(false); }
  }

  const F = (label: string, key: keyof Species, type: 'text' | 'number' = 'text') => (
    <div className="field"><label htmlFor={'sp-' + key}>{label}</label>
      <input id={'sp-' + key} className="inp" type={type} value={String(edit![key] ?? '')}
        onChange={(e) => setEdit({ ...edit!, [key]: type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value })} />
    </div>
  );

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <button className="btn block" onClick={() => { setEdit(blank()); setIsNew(true); }}>+ {tx('Add a tree type', 'नया पेड़ जोड़ें')}</button>
      </div>

      {edit && (
        <div className="panel" style={{ marginBottom: 20 }}>
          <h2>{isNew ? tx('New tree type', 'नया पेड़') : nm(edit)}</h2>
          <div className="par">
            <div className="field"><label>{tx('Short id (english)', 'छोटी id (अंग्रेज़ी)')}</label>
              <input className="inp" value={edit.id} disabled={!isNew} onChange={(e) => setEdit({ ...edit, id: e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '') })} />
            </div>
            {F(tx('English name', 'अंग्रेज़ी नाम'), 'en')}
            {F(tx('Hindi name', 'हिन्दी नाम'), 'hi')}
            {F(tx('Scientific name', 'वैज्ञानिक नाम'), 'sci')}
            {F(tx('Use (English)', 'उपयोग (अंग्रेज़ी)'), 'use_en')}
            {F(tx('Use (Hindi)', 'उपयोग (हिन्दी)'), 'use_hi')}
            {F(tx('Gap between trees (m)', 'पेड़ों में दूरी (मी.)'), 'spacing_m', 'number')}
            {F(tx('Price (₹)', 'भाव (₹)'), 'rate', 'number')}
            {F(tx('Height when planted (cm)', 'लगाते समय ऊँचाई (सेमी)'), 'h0', 'number')}
            {F(tx('List order', 'क्रम'), 'sort', 'number')}
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '8px 0 12px' }}>
            <input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} style={{ width: 18, height: 18 }} />
            <span>{tx('Citizens can choose it', 'नागरिक इसे चुन सकें')}</span>
          </label>
          <div className="btns">
            <button className="btn sm" onClick={save} disabled={busy}>{tx('Save', 'सहेजें')}</button>
            <button className="btn sm ghost" onClick={() => { setEdit(null); setIsNew(false); }}>{tx('Cancel', 'रद्द करें')}</button>
          </div>
        </div>
      )}

      <div className="cardgrid">
        {species.map((s) => (
          <div className={'card' + (s.active ? '' : ' off')} key={s.id}>
            <div className="head">
              <i className="badge good"><TreePhoto id={s.id} /></i>
              <div><h3>{nm(s)}</h3><div className="tiny">{hi ? s.use_hi : s.use_en}</div></div>
              <span className={'chip ' + (s.active ? 'good' : '')}>{s.active ? tx('Shown', 'दिखता है') : tx('Hidden', 'छुपा है')}</span>
            </div>
            <div className="facts">
              <span><Icon name="rupee" />{s.rate}</span>
              <span>↔ {s.spacing_m} {tx('m gap', 'मी. दूरी')}</span>
              <span>↕ {s.h0} {tx('cm', 'सेमी')}</span>
            </div>
            <div className="nav2">
              <button className="btn ghost" onClick={() => { setEdit(s); setIsNew(false); window.scrollTo(0, 0); }}><Icon name="edit" />{tx('Edit', 'बदलें')}</button>
              <button className="btn ghost" disabled={busy} onClick={() => toggle(s)}><Icon name="eye" />{s.active ? tx('Hide', 'छुपाएँ') : tx('Show', 'दिखाएँ')}</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
