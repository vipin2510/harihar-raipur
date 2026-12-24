import React, { useEffect, useRef, useState } from 'react';
import { useData, useToast, errorText } from '@shared/store';
import { useLang } from '../ctx';
import type { Tab } from '../App';
import { deviceId, savedName, savedPhone, rememberCitizen } from '@shared/device';
import { LOCS, LOC, SITES, SITE, SPACES, SPACE, nearestLoc, inMap, BLOCKS, GRIDS, Area, longBatch, hiBatch, batchFor } from '@shared/reference';
import { cleanPhone } from '@shared/domain';
import { createRequest, NewRequest } from '@shared/api';
import { isNetworkError, newId, queueRequest } from '@shared/offline';
import { RaipurMap } from '@shared/components/RaipurMap';
import { TreePhoto } from '@shared/components/TreePhoto';
import { ZoningSheets } from '@shared/components/ZoningSheets';
import { DP2031 } from '@shared/reference';
import { Icon } from '@shared/components/ui';
import type { Request } from '@shared/types';

interface Form {
  loc: string; addr: string;
  lat: number | null; lng: number | null; pinned: boolean;
  species: string; name: string; phone: string; commit: boolean;
  area: Area; village: string; gp: string;
  id: string; // stays the same across retries of this application
}
const newForm = (): Form => ({
  loc: '', addr: '', lat: null, lng: null, pinned: false,
  species: '', name: savedName(), phone: savedPhone(), commit: false,
  area: 'city', village: '', gp: '', id: newId(),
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
  const [queued, setQueued] = useState(false);
  const [zoning, setZoning] = useState(false);
  const [sheets, setSheets] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);

  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.closest('.pbody')?.scrollTo(0, 0); }, [step, done, queued]);
  const rural = form.area === 'district';

  const set = (patch: Partial<Form>) => { setForm((f) => ({ ...f, ...patch })); setErr(''); };

  function useMyLocation() {
    if (!('geolocation' in navigator)) { toast(lang === 'hi' ? 'इस डिवाइस पर स्थान उपलब्ध नहीं।' : 'Location is not available on this device.'); return; }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude, lng = pos.coords.longitude;
        setForm((f) => ({ ...f, lat, lng, pinned: true, loc: f.loc || (f.area === 'city' ? nearestLoc(lat, lng).id : '') }));
        setErr(''); setGeoBusy(false);
        toast(lang === 'hi' ? 'आपका वर्तमान स्थान चुना गया।' : 'Using your current location.');
      },
      () => { setGeoBusy(false); toast(lang === 'hi' ? 'स्थान नहीं मिल सका। कृपया नक्शे पर टैप करें।' : 'Could not get your location. Tap the map instead.'); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  function validate(s: number): string {
    if (s === 1) {
      if (rural) {
        if (!form.loc || !form.village.trim() || !form.gp.trim() || !form.addr.trim()) return 'err_village';
        if (!form.pinned) return 'err_pin'; // there is no village list to place it by
      } else if (!form.loc || !form.addr.trim()) return 'err_loc';
    }
    if (s === 2) { if (!form.species) return 'err_trees'; }
    if (s === 3) { if (!form.name.trim()) return 'err_name'; if (!/^\d{10}$/.test(form.phone)) return 'err_phone'; if (!form.commit) return 'err_commit'; }
    return '';
  }

  function next() { const e = validate(step); if (e) { setErr(t(e)); return; } setErr(''); setStep(step + 1); }
  function back() { setErr(''); setStep(Math.max(1, step - 1)); }

  async function submit() {
    if (busy) return;
    const e = validate(3); if (e) { setErr(t(e)); return; }
    setBusy(true);
    const lo = LOC(form.loc)!;
    // Scheme: one person, one tree, on a public place.
    const data: NewRequest = {
      id: form.id, name: form.name.trim(), phone: form.phone,
      loc: form.loc, site: 'public', space: 's',
      addr: rural ? `${form.village.trim()}, GP ${form.gp.trim()}: ${form.addr.trim()}` : form.addr.trim(),
      lat: form.lat != null ? form.lat : lo.lat, lng: form.lng != null ? form.lng : lo.lng,
      items: [{ species: form.species, qty: 1 }], device_id: deviceId(),
    };
    const reset = () => { rememberCitizen(data.name, data.phone); setForm(newForm()); setStep(1); setErr(''); };
    try {
      const req = await createRequest(data);
      reset(); setDone(req);
      await reload();
    } catch (ex: any) {
      if (isNetworkError(ex) && queueRequest(data)) { reset(); setQueued(true); await reload(); }
      else setErr(errorText(ex, lang === 'hi'));
    } finally { setBusy(false); }
  }

  if (queued) {
    return (
      <>
        <div className="ok" ref={top} role="status">
          <h2>{t('savedT')}</h2>
          <div className="muted">{t('savedB')}</div>
        </div>
        <button className="btn block" onClick={() => setQueued(false)}>{t('another')}</button>
      </>
    );
  }

  if (done) {
    const batch = done.batch;
    return (
      <>
        <div className="ok" ref={top} role="status">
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

  return (
    <>
      <div className="stp" ref={top}>
        {[1, 2, 3].map((i) => <span key={i} className={step === i ? 'on' : ''}>{i}. {t('st' + i)}</span>)}
      </div>

      {step === 1 && (
        <>
          <div className="seg" role="group" style={{ marginBottom: 14 }}>
            {(['city', 'district'] as Area[]).map((a) => (
              <button type="button" key={a} className={form.area === a ? 'on' : ''} aria-pressed={form.area === a}
                onClick={() => { if (a !== form.area) set({ area: a, loc: '', lat: null, lng: null, pinned: false }); }}>{t('a_' + a)}</button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="f-loc">{t(rural ? 'block' : 'locality')}</label>
            <select className="sel" id="f-loc" value={form.loc}
              onChange={(e) => {
                const v = e.target.value;
                setForm((f) => {
                  const nf = { ...f, loc: v };
                  if (!f.pinned && f.area === 'city' && LOC(v)) { nf.lat = LOC(v)!.lat; nf.lng = LOC(v)!.lng; }
                  return nf;
                });
                setErr('');
              }}>
              <option value="">{t('choose')}</option>
              {(rural ? BLOCKS : LOCS).map((l) => <option key={l.id} value={l.id}>{nm(l)}</option>)}
            </select>
          </div>
          {rural && (
            <>
              <div className="field">
                <label htmlFor="f-village">{t('village')}</label>
                <input className="inp" id="f-village" value={form.village} onChange={(e) => set({ village: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="f-gp">{t('panchayat')}</label>
                <input className="inp" id="f-gp" value={form.gp} onChange={(e) => set({ gp: e.target.value })} />
              </div>
            </>
          )}
          <div className="field">
            <label htmlFor="f-addr">{t('landmark')}</label>
            <input className="inp" id="f-addr" value={form.addr} placeholder={t('landmarkPh')}
              onChange={(e) => set({ addr: e.target.value })} />
          </div>
          <div className="pinbox">
            <span className="lab">{t('pinHint')}</span>
            <button type="button" className="btn sm geo-btn" onClick={useMyLocation} disabled={geoBusy} style={{ marginTop: 6 }}>
              📍 {geoBusy ? (lang === 'hi' ? 'ढूँढ रहे हैं…' : 'Locating…') : (lang === 'hi' ? 'मेरी वर्तमान जगह चुनें' : 'Use my current location')}
            </button>
            {!rural && <div className="zonerow" style={{ marginTop: 6 }}>
              <label className="zswitch">
                <input type="checkbox" checked={zoning} onChange={(e) => setZoning(e.target.checked)} />
                <span>{lang === 'hi' ? 'भू-उपयोग (DP-2031)' : 'Land use (DP-2031)'}</span>
              </label>
              <button type="button" className="btn sm ghost" onClick={() => setSheets(true)}>
                {lang === 'hi' ? 'नक्शे ↗' : 'Maps ↗'}
              </button>
            </div>}
            <div style={{ marginTop: 6 }}>
              <RaipurMap area={form.area} hi={lang === 'hi'} pinMode label={t('pinHint')}
                overlay={zoning ? { ...DP2031.core, opacity: 0.5 } : null}
                pin={form.lat != null ? { lat: form.lat, lng: form.lng! } : null}
                onPin={(lat, lng) => set({ lat, lng, pinned: true, loc: form.loc || (rural ? '' : nearestLoc(lat, lng).id) })} />
            </div>
            {form.pinned && <div className="tiny" style={{ marginTop: 4 }}>{t('pinSet')}</div>}
            {form.pinned && form.lat != null && !inMap(form.lat, form.lng!, GRIDS[form.area]) && (
              <div className="err" role="alert">{lang === 'hi'
                ? 'यह जगह नक्शे से बाहर है। कृपया जाँच लें और पता विस्तार से लिखें।'
                : 'This spot is outside the map. Please check it and describe the address fully.'}</div>
            )}
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 style={{ marginBottom: 2 }}>{t('pickTrees')}</h3>
          <p className="tiny" style={{ marginTop: 0 }}>{lang === 'hi' ? 'प्रति व्यक्ति एक पेड़। जो चाहें वह चुनें।' : 'One tree per person. Choose the one you want.'}</p>
          {species.map((s) => (
            <button type="button" className={'sp sp-pick sp-img' + (form.species === s.id ? ' on' : '')} key={s.id} aria-pressed={form.species === s.id} onClick={() => set({ species: s.id })}>
              <i className="thumb"><TreePhoto id={s.id} /></i>
              <div>
                <b>{nm(s)}</b>
                <div className="sci">{s.sci}</div>
                <div className="tiny">{lang === 'hi' ? s.use_hi : s.use_en} · {t('spacing', s.spacing_m)}</div>
              </div>
              <span className={'pickdot' + (form.species === s.id ? ' on' : '')} aria-hidden="true" />
            </button>
          ))}
        </>
      )}

      {step === 3 && (() => {
        const lo = LOC(form.loc);
        const sp = species.find((s) => s.id === form.species);
        return (
          <>
            <div className="card">
              <div className="lab">{t('summary')}</div>
              <div style={{ marginTop: 4 }}><b>{lo ? nm(lo) : ''}</b>, {rural ? form.village + ', ' : ''}{form.addr}</div>
              <div className="tiny">{nm(SITE('public')!)} · 1 {t('treesU')}</div>
              <div className="tiny">{sp ? nm(sp) : ''}</div>
            </div>
            <div className="field">
              <label htmlFor="f-name">{t('yourName')}</label>
              <input className="inp" id="f-name" value={form.name} autoComplete="name" onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="f-phone">{t('phone')}</label>
              <input className="inp" id="f-phone" value={form.phone} type="tel" inputMode="numeric" autoComplete="tel" onChange={(e) => set({ phone: cleanPhone(e.target.value) })} />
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
      <p className="tiny" style={{ marginTop: 10 }}>{t('win')}: {lang === 'hi' ? hiBatch(batchFor(Date.now())) : longBatch(batchFor(Date.now()))} · {t('allYear')}</p>
      {sheets && <ZoningSheets hi={lang === 'hi'} onClose={() => setSheets(false)} />}
    </>
  );
}
