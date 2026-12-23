import React, { useState } from 'react';
import { useData, useToast, errorText } from '@shared/store';
import { useLang } from '../ctx';
import type { Tab } from '../App';
import { deviceId, savedPhone } from '@shared/device';
import { HELP_TYPES, HELP_SLA, LOC } from '@shared/reference';
import { fd, cleanPhone } from '@shared/domain';
import { createHelp } from '@shared/api';
import { readPhoto } from '@shared/photo';
import { Icon } from '@shared/components/ui';
import type { HelpRequest } from '@shared/types';

export function Help({ initialTree, onTab }: { initialTree?: string; onTab: (t: Tab) => void }) {
  const { t, lang, nm } = useLang();
  const { trees, helps, spById, reload } = useData();
  const toast = useToast();
  const did = deviceId();
  const myTrees = trees.filter((x) => x.device_id === did);

  const [type, setType] = useState('');
  const [tree, setTree] = useState(initialTree || '');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [urgent, setUrgent] = useState(false);
  const [phone, setPhone] = useState(savedPhone());
  const [err, setErr] = useState('');
  const [done, setDone] = useState<HelpRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const respText = (ty: string, urg: boolean) => {
    const s = HELP_SLA[ty];
    if (s === 'next') return t('respNext');
    const n = urg ? 1 : (s as number);
    return n === 1 ? t('response1') : t('response', n);
  };
  const respShort = (ty: string) => {
    const s = HELP_SLA[ty];
    return s === 'next' ? t('respShortNext') : '≤ ' + s + ' ' + t('daysS');
  };

  async function send() {
    const e = !type ? 'err_htype' : !tree ? 'err_tree' : !/^\d{10}$/.test(phone) ? 'err_phone' : '';
    if (e) { setErr(t(e)); return; }
    if (busy) return;
    setBusy(true);
    try {
      const rec = await createHelp({ tree_id: tree, type, note: note.trim(), photo, urgent, phone, device_id: did });
      setDone(rec); setType(''); setTree(''); setNote(''); setPhoto(null); setUrgent(false); setErr('');
      toast(t('helpSent'));
      await reload();
    } catch (ex: any) { setErr(errorText(ex, lang === 'hi')); }
    finally { setBusy(false); }
  }

  const mineHelps = helps.filter((x) => x.device_id === did);

  function HelpSteps({ x }: { x: HelpRequest }) {
    const i = x.status === 'open' ? 0 : x.status === 'assigned' ? 1 : 2;
    const labels = [t('hsent'), t('hs_assigned'), t('hs_resolved')];
    return (
      <ol className="steps t3">
        {labels.map((l, j) => <li key={j} className={(j < i || i === 2) ? 'done' : j === i ? 'cur' : ''}><i />{l}</li>)}
      </ol>
    );
  }

  return (
    <>
      <h2 className="ph1" style={{ fontSize: 22 }}>{t('helpTitle')}</h2>
      <p className="muted" style={{ margin: '0 0 6px' }}>{t('helpSub')}</p>

      {done && (
        <div className="ok" style={{ textAlign: 'left', marginTop: 12 }}>
          <div style={{ color: 'var(--leaf)' }}><Icon name="check" /></div>
          <b>{t('helpSent')}</b>
          <div className="muted">{t('ref')}: <b>{done.code}</b> · {respText(done.type, done.urgent)}</div>
        </div>
      )}

      {!myTrees.length ? (
        <>
          <p className="muted" style={{ marginTop: 14 }}>{t('noTreesHelp')}</p>
          <button className="btn" onClick={() => onTab('apply')}>{t('applyCta')}</button>
        </>
      ) : (
        <>
          <div className="lab" style={{ marginTop: 14 }}>{t('helpStep1')}</div>
          <div className="hgrid">
            {HELP_TYPES.map((k) => (
              <button key={k} className={'hopt' + (type === k ? ' on' : '')} aria-pressed={type === k} onClick={() => { setType(k); setErr(''); setDone(null); }}>
                <b>{t('h_' + k)}</b><span className="chip">{respShort(k)}</span><span>{t('hd_' + k)}</span>
              </button>
            ))}
          </div>

          {type && (
            <>
              <div className="hdet">
                <div><h4>{t('crewDoes')}</h4><p>{t('hp_' + type)}</p></div>
                <div><h4>{t('whileWait')}</h4><p>{t('ht_' + type)}</p></div>
                <div><span className="chip leaf">{respText(type, urgent)}</span></div>
              </div>
              <div className="lab">{t('helpStep2')}</div>
              <div className="opts" style={{ margin: '6px 0 14px' }}>
                {myTrees.map((tr) => {
                  const sp = spById(tr.species);
                  return (
                    <button key={tr.id} className={'opt' + (tree === tr.id ? ' on' : '')} aria-pressed={tree === tr.id} onClick={() => { setTree(tr.id); setErr(''); }}>
                      {sp ? nm(sp) : tr.species} <span className="tiny">{tr.code}</span>
                    </button>
                  );
                })}
              </div>
              <div className="lab" style={{ marginBottom: 6 }}>{t('helpStep3')}</div>
              <div className="field">
                <label htmlFor="h-note">{t('note')}</label>
                <textarea className="txa" id="h-note" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="h-photo">{t('addPhoto')}</label>
                <input id="h-photo" type="file" accept="image/*" className="inp"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]; if (!f) return;
                    const u = await readPhoto(f);
                    if (!u) toast(lang === 'hi' ? 'फोटो पढ़ी नहीं जा सकी। दूसरी फोटो चुनें।' : 'Could not read that photo. Try another one.');
                    setPhoto(u);
                  }} />
                <div style={{ marginTop: 6 }}>{photo && <img className="ph" src={photo} alt="" />}</div>
              </div>
              <div className="field">
                <label htmlFor="h-phone">{t('contactPh')}</label>
                <input className="inp" id="h-phone" value={phone} type="tel" inputMode="numeric" autoComplete="tel" onChange={(e) => setPhone(cleanPhone(e.target.value))} />
              </div>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, marginBottom: 12 }}>
                <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} style={{ marginTop: 4, width: 18, height: 18 }} />
                <span>{t('urgent')}</span>
              </label>
              {err && <div className="err" role="alert">{err}</div>}
              <button className="btn block" onClick={send} disabled={busy}>{busy ? '…' : t('sendHelp')}</button>
            </>
          )}
        </>
      )}

      <h2 style={{ fontSize: 19, margin: '24px 0 10px' }}>{t('myHelp')}</h2>
      {mineHelps.length ? mineHelps.map((x) => {
        const tr = trees.find((tt) => tt.id === x.tree_id);
        const sp = tr && spById(tr.species);
        return (
          <div className="card" key={x.id}>
            <div className="row">
              <div><h3>{sp ? nm(sp) : ''}</h3><div className="tiny">{x.code} · {fd(x.created_at)}</div></div>
              {x.urgent && <span className="chip bad">!</span>}
            </div>
            <div style={{ marginTop: 6, fontSize: 14 }}><b>{t('h_' + x.type)}</b>{x.note ? '. ' + x.note : ''}</div>
            <HelpSteps x={x} />
            {x.assignee && <div className="tiny">{t('crewL')}: {x.assignee}</div>}
            {x.resolved_note && <div className="tiny" style={{ marginTop: 4 }}>{x.resolved_note}</div>}
          </div>
        );
      }) : <p className="muted">{t('noHelp')}</p>}
    </>
  );
}
