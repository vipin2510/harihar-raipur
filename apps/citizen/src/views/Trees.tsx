import React, { useState } from 'react';
import { useData, useToast, useAction } from '@shared/store';
import { useLang } from '../ctx';
import { deviceId } from '@shared/device';
import { LOC, longBatch, hiBatch, CHIPC } from '@shared/reference';
import { treeState, lastU, daysAgo, fd, fds, itemsText } from '@shared/domain';
import { addUpdate } from '@shared/api';
import { readPhoto } from '@shared/photo';
import { Icon } from '@shared/components/ui';
import { Photo } from '@shared/components/Photo';
import type { Request, Tree, TreeCond } from '@shared/types';

const ORDER = ['received', 'approved', 'pit_dug', 'planted'];

function ReqSteps({ r }: { r: Request }) {
  const { t } = useLang();
  if (r.status === 'rejected') return <div style={{ marginTop: 8 }}><span className="chip bad">{t('s_rejected')}</span></div>;
  const idx = ORDER.indexOf(r.status);
  return (
    <ol className="steps">
      {ORDER.map((s, i) => (
        <li key={s} className={(i < idx || r.status === 'planted') ? 'done' : i === idx ? 'cur' : ''}><i />{t('s_' + s)}</li>
      ))}
    </ol>
  );
}

interface Sheet { cond: TreeCond; h: string; note: string; photo: string | null; err: string; }

function TreeCard({ tree, onHelp }: { tree: Tree; onHelp: (id: string) => void }) {
  const { t, nm, lang } = useLang();
  const { spById } = useData();
  const toast = useToast();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const { busy, run } = useAction(lang === 'hi');

  const sp = spById(tree.species);
  const u = lastU(tree);
  const st = treeState(tree);
  const first = tree.updates[0] || u;
  const age = daysAgo(tree.planted_on);

  async function save() {
    if (!sheet) return;
    const h = parseFloat(sheet.h);
    if (!(h >= 1 && h <= 2000)) { setSheet({ ...sheet, err: t('err_h') }); return; }
    const ok = await run(() => addUpdate(tree.id, Math.round(h), sheet.cond, sheet.note.trim(), sheet.photo, 'citizen'), t('saved'));
    if (ok) setSheet(null); // on failure keep what the citizen typed
  }

  return (
    <div className="card tcard">
      <div className="row">
        <div><h3>{sp ? nm(sp) : tree.species}</h3><div className="tiny">{tree.code} · {LOC(tree.loc) ? nm(LOC(tree.loc)!) : tree.loc}</div></div>
        <span className={'chip ' + CHIPC[st]}>{t('c_' + st)}</span>
      </div>
      <div className="meta">
        <span>{t('ageT', age)}</span>
        <span>{t('height')}: <b>{u.height_cm} cm</b> (+{u.height_cm - first.height_cm})</span>
        <span>{t('lastUpd')}: {u.by === 'dept' && tree.updates.length <= 1 ? t('never') : fds(u.ts)}</span>
      </div>
      {u.photo && <Photo className="ph" src={u.photo} />}
      <div className="acts">
        <button className="btn sm" onClick={() => setSheet(sheet ? null : { cond: 'ok', h: String(u.height_cm || ''), note: '', photo: null, err: '' })}>
          <Icon name="cam" /> {t('addUpd')}
        </button>
        <button className="btn sm ghost" onClick={() => onHelp(tree.id)}>{t('askHelp')}</button>
      </div>
      {sheet && (
        <div className="sheet">
          <div className="field">
            <label htmlFor={'h-' + tree.id}>{t('heightCm')}</label>
            <input id={'h-' + tree.id} className="inp" type="number" inputMode="numeric" min={1} max={2000} value={sheet.h}
              onChange={(e) => setSheet({ ...sheet, h: e.target.value })} />
          </div>
          <div className="field">
            <span className="lab">{t('howLooks')}</span>
            <div className="opts">
              {(['thriving', 'ok', 'stressed', 'dying', 'dead'] as TreeCond[]).map((k) => (
                <button key={k} className={'opt' + (sheet.cond === k ? ' on' : '')} aria-pressed={sheet.cond === k} onClick={() => setSheet({ ...sheet, cond: k })}>{t('c_' + k)}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor={'n-' + tree.id}>{t('note')}</label>
            <textarea id={'n-' + tree.id} className="txa" value={sheet.note} onChange={(e) => setSheet({ ...sheet, note: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={'p-' + tree.id}>{t('addPhoto')}</label>
            <input id={'p-' + tree.id} type="file" accept="image/*" className="inp"
              onChange={async (e) => {
                const f = e.target.files?.[0]; if (!f) return;
                const u2 = await readPhoto(f);
                if (!u2) toast(lang === 'hi' ? 'फोटो पढ़ी नहीं जा सकी। दूसरी फोटो चुनें।' : 'Could not read that photo. Try another one.');
                setSheet((s) => s && ({ ...s, photo: u2 }));
              }} />
            <div style={{ marginTop: 6 }}>{sheet.photo && <img className="ph" src={sheet.photo} alt="" />}</div>
          </div>
          {sheet.err && <div className="err">{sheet.err}</div>}
          <div className="btns">
            <button className="btn sm" onClick={save} disabled={busy}>{t('save')}</button>
            <button className="btn sm ghost" onClick={() => setSheet(null)}>{t('cancel')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Trees({ onHelp }: { onHelp: (id?: string) => void }) {
  const { t, lang } = useLang();
  const { reqs, trees, spById } = useData();
  const did = deviceId();
  const apps = reqs.filter((r) => r.device_id === did && r.status !== 'planted');
  const mine = trees.filter((x) => x.device_id === did);

  return (
    <>
      <h2 style={{ fontSize: 19, marginBottom: 10 }}>{t('myApps')}</h2>
      {apps.length ? apps.map((r) => (
        <div className="card" key={r.id}>
          <div className="row">
            <div><h3>{r.code}</h3><div className="tiny">{fd(r.created_at)} · {LOC(r.loc) ? (lang === 'hi' ? LOC(r.loc)!.hi : LOC(r.loc)!.en) : r.loc}</div></div>
            <span className="chip">{lang === 'hi' ? hiBatch(r.batch) : longBatch(r.batch)}</span>
          </div>
          <div style={{ marginTop: 6, fontSize: 14 }}>{itemsText(r, spById, lang === 'hi')}</div>
          <ReqSteps r={r} />
        </div>
      )) : <p className="muted">{t('noApps')}</p>}

      <h2 style={{ fontSize: 19, margin: '20px 0 10px' }}>{t('myTrees')}</h2>
      {mine.length ? mine.map((tr) => <TreeCard key={tr.id} tree={tr} onHelp={onHelp} />) : <p className="muted">{t('noTrees')}</p>}
    </>
  );
}
