import React, { useState } from 'react';
import { useData, useToast } from '@shared/store';
import { useLang } from '../ctx';
import type { Tab } from '../App';
import { deviceId, savedName, savedPhone, rememberCitizen } from '@shared/device';
import { LOCS, LOC, SITES, SITE, SPACES, SPACE, nearestLoc, longBatch, hiBatch, batchFor } from '@shared/reference';
import { clamp, fd } from '@shared/domain';
import { cutoff } from '@shared/reference';
import { createRequest } from '@shared/api';
import { MapSVG } from '@shared/components/MapSVG';
import { ZoningSheets } from '@shared/components/ZoningSheets';
import { DP2031 } from '@shared/reference';
import { Icon } from '@shared/components/ui';
import type { Request } from '@shared/types';

interface Form {
  loc: string; site: string; space: string; addr: string;
  lat: number | null; lng: number | null; pinned: boolean;
  items: Record<string, number>; name: string; phone: string; commit: boolean;
}
const newForm = (): Form => ({
  loc: '', site: '', space: '', addr: '', lat: null, lng: null, pinned: false,
  items: {}, name: savedName(), phone: savedPhone(), commit: false,
});

export function Apply({ onTab }: { onTab: (t: Tab) => void }) {
  const { t, lang, nm } = useLang();
  const { species, reload } = useData();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Form>(newForm);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<Request | null>(null);
  const [busy, setBusy] = useState(false);
  const [zoning, setZoning] = useState(false);
  const [sheets, setSheets] = useState(false);

  const total = Object.values(form.items).reduce((a, b) => a + b, 0);
  const set = (patch: Partial<Form>) => { setForm((f) => ({ ...f, ...patch })); setErr(''); };

  function validate(s: number): string {
    if (s === 1) { if (!form.loc || !form.addr.trim()) return 'err_loc'; if (!form.site || !form.space) return 'err_site'; }
    if (s === 2) { if (total < 1) return 'err_trees'; if (total > SPACE(form.space)!.cap) return 'err_cap'; }
    if (s === 3) { if (!form.name.trim()) return 'err_name'; if (!/^\d{10}$/.test(form.phone.replace(/\s/g, ''))) return 'err_phone'; if (!form.commit) return 'err_commit'; }
    return '';
  }

  function next() { const e = validate(step); if (e) { setErr(t(e)); return; } setErr(''); setStep(step + 1); }
  function back() { setErr(''); setStep(Math.max(1, step - 1)); }

  async function submit() {
    const e = validate(3); if (e) { setErr(t(e)); return; }
    setBusy(true);
    try {
      const lo = LOC(form.loc)!;
      const items = Object.keys(form.items).filter((k) => form.items[k] > 0).map((k) => ({ species: k, qty: form.items[k] }));
      const req = await createRequest({
        name: form.name.trim(), phone: form.phone.replace(/\s/g, ''),
        loc: form.loc, site: form.site, space: form.space, addr: form.addr.trim(),
        lat: form.lat != null ? form.lat : lo.lat, lng: form.lng != null ? form.lng : lo.lng,
        items, device_id: deviceId(),
      });
      rememberCitizen(form.name.trim(), form.phone.replace(/\s/g, ''));
      setDone(req);
      setForm(newForm()); setStep(1); setErr('');
      await reload();
    } catch (ex: any) {
      setErr(ex?.message || 'Could not submit');
    } finally { setBusy(false); }
  }

  function qty(id: string, d: number) {
    setForm((f) => ({ ...f, items: { ...f.items, [id]: clamp((f.items[id] || 0) + d, 0, 20) } }));
    setErr('');
  }

  if (done) {
    const batch = done.batch;
    return (
      <>
        <div className="ok">
          <div style={{ color: 'var(--leaf)' }}><Icon name="check" /></div>
          <h2>{t('done')}</h2>
          <div className="muted">{t('doneNo')}</div>
          <div className="big">{done.code}</div>
          <div className="muted">{t('doneWin')}: <b>{lang === 'hi' ? hiBatch(batch) : longBatch(batch)}</b></div>
        </div>
        <h3 style={{ marginBottom: 8 }}>{t('next')}</h3>
        <ol className="how">
          <li><b>1</b><span>{t('n1')}</span></li>
          <li><b>2</b><span>{t('n2')}</span></li>
          <li><b>3</b><span>{t('n3')}</span></li>
        </ol>
        <div className="nav2" style={{ flexDirection: 'column' }}>
          <button className="btn" onClick={() => onTab('trees')}>{t('track')}</button>
          <button className="btn ghost" onClick={() => setDone(null)}>{t('another')}</button>
        </div>
      </>
    );
  }

  const cap = form.space ? SPACE(form.space)!.cap : 0;

  return (
    <>
      <div className="stp">
        {[1, 2, 3].map((i) => <span key={i} className={step === i ? 'on' : ''}>{i}. {t('st' + i)}</span>)}
      </div>

      {step === 1 && (
        <>
          <div className="field">
            <label htmlFor="f-loc">{t('locality')}</label>
            <select className="sel" id="f-loc" value={form.loc}
              onChange={(e) => {
                const v = e.target.value;
                setForm((f) => {
                  const nf = { ...f, loc: v };
                  if (!f.pinned && LOC(v)) { nf.lat = LOC(v)!.lat; nf.lng = LOC(v)!.lng; }
                  return nf;
                });
                setErr('');
              }}>
              <option value="">{t('choose')}</option>
              {LOCS.map((l) => <option key={l.id} value={l.id}>{nm(l)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-addr">{t('landmark')}</label>
            <input className="inp" id="f-addr" value={form.addr} placeholder={t('landmarkPh')}
              onChange={(e) => set({ addr: e.target.value })} />
          </div>
          <div className="field">
            <span className="lab">{t('siteType')}</span>
            <div className="opts">
              {SITES.map((s) => (
                <button key={s.id} className={'opt' + (form.site === s.id ? ' on' : '')} onClick={() => set({ site: s.id })}>{nm(s)}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="lab">{t('space')}</span>
            <div className="opts">
              {SPACES.map((s) => (
                <button key={s.id} className={'opt' + (form.space === s.id ? ' on' : '')} onClick={() => set({ space: s.id })}>{nm(s)}</button>
              ))}
            </div>
          </div>
          <div className="pinbox">
            <span className="lab">{t('pinHint')}</span>
            <div className="zonerow" style={{ marginTop: 6 }}>
              <label className="zswitch">
                <input type="checkbox" checked={zoning} onChange={(e) => setZoning(e.target.checked)} />
                <span>{lang === 'hi' ? 'भू-उपयोग (DP-2031)' : 'Land use (DP-2031)'}</span>
              </label>
              <button type="button" className="btn sm ghost" onClick={() => setSheets(true)}>
                {lang === 'hi' ? 'नक्शे ↗' : 'Maps ↗'}
              </button>
            </div>
            <div style={{ marginTop: 6 }}>
              <MapSVG hi={lang === 'hi'} pinMode label={t('pinHint')}
                overlay={zoning ? { ...DP2031.core, opacity: 0.5 } : null}
                pin={form.lat != null ? { lat: form.lat, lng: form.lng! } : null}
                onPin={(lat, lng) => set({ lat, lng, pinned: true, loc: form.loc || nearestLoc(lat, lng).id })} />
            </div>
            {form.pinned && <div className="tiny" style={{ marginTop: 4 }}>{t('pinSet')}</div>}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 style={{ marginBottom: 2 }}>{t('pickTrees')}</h3>
          {species.map((s) => {
            const q = form.items[s.id] || 0;
            const big = s.spacing_m >= 10 && form.space !== 'l';
            return (
              <div className="sp" key={s.id}>
                <div>
                  <b>{nm(s)}</b>
                  <div className="sci">{s.sci}</div>
                  <div className="tiny">{lang === 'hi' ? s.use_hi : s.use_en} · {t('spacing', s.spacing_m)}</div>
                </div>
                <div className="qty">
                  <button onClick={() => qty(s.id, -1)} aria-label="−">−</button>
                  <output>{q}</output>
                  <button onClick={() => qty(s.id, 1)} aria-label="+">+</button>
                </div>
                {big && q > 0 && <div className="wn"><span className="chip warn">{t('bigWarn')}</span></div>}
              </div>
            );
          })}
          <div className="totbar">
            <span>{t('total')}</span>
            <span style={{ color: total > cap ? 'var(--bad)' : 'inherit' }}>{total} / {cap} <span className="tiny">{t('maxFor')}</span></span>
          </div>
        </>
      )}

      {step === 3 && (() => {
        const lo = LOC(form.loc);
        return (
          <>
            <div className="card">
              <div className="lab">{t('summary')}</div>
              <div style={{ marginTop: 4 }}><b>{lo ? nm(lo) : ''}</b>, {form.addr}</div>
              <div className="tiny">{nm(SITE(form.site)!)} · {total} {t('treesU')}</div>
              <div className="tiny">{Object.keys(form.items).filter((k) => form.items[k] > 0)
                .map((k) => { const sp = species.find((s) => s.id === k)!; return nm(sp) + ' ×' + form.items[k]; }).join(', ')}</div>
            </div>
            <div className="field">
              <label htmlFor="f-name">{t('yourName')}</label>
              <input className="inp" id="f-name" value={form.name} autoComplete="name" onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="f-phone">{t('phone')}</label>
              <input className="inp" id="f-phone" value={form.phone} inputMode="numeric" maxLength={10} autoComplete="tel" onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14 }}>
              <input type="checkbox" checked={form.commit} onChange={(e) => set({ commit: e.target.checked })} style={{ marginTop: 4, width: 18, height: 18 }} />
              <span>{t('commit')}</span>
            </label>
          </>
        );
      })()}

      {err && <div className="err" role="alert">{err}</div>}
      <div className="nav2">
        {step > 1 && <button className="btn ghost" onClick={back}>{t('back')}</button>}
        {step < 3
          ? <button className="btn" onClick={next}>{t('cont')}</button>
          : <button className="btn" onClick={submit} disabled={busy}>{busy ? '…' : t('submit')}</button>}
      </div>
      <p className="tiny" style={{ marginTop: 10 }}>{t('win')}: {longBatch(batchFor(Date.now()))} · {t('applyBy')} {fd(cutoff(batchFor(Date.now())))}</p>
      {sheets && <ZoningSheets hi={lang === 'hi'} onClose={() => setSheets(false)} />}
    </>
  );
}
