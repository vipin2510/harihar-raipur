import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import { daysAgo } from '@shared/domain';
import { HELP_PRI, PRIC, CREWS, LOC } from '@shared/reference';
import { assignHelp, resolveHelp } from '@shared/api';
import { I18N } from '@shared/i18n';
import type { HelpRequest } from '@shared/types';

const helpPri = (h: HelpRequest) => (h.urgent ? 'high' : HELP_PRI[h.type]);
const PR_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };
const TABS: [string, string][] = [['open', 'Needs action'], ['assigned', 'Assigned'], ['resolved', 'Resolved'], ['all', 'All']];

export function HelpDesk() {
  const { helps, trees, spById } = useData();
  const { busy, run } = useAction();
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const list = helps.filter((h) => tab === 'all' || (tab === 'open' ? h.status !== 'resolved' : h.status === tab))
    .sort((a, b) => {
      const rank = (x: HelpRequest) => x.status === 'resolved' ? 9 : PR_ORDER[helpPri(x)];
      return (rank(a) - rank(b)) || (+new Date(a.created_at) - +new Date(b.created_at));
    });

  const assign = (id: string, crew: string) => run(() => assignHelp(id, crew || null));
  async function resolve(id: string) {
    const ok = await run(() => resolveHelp(id, note.trim(), CREWS[0]), 'Marked resolved. The citizen sees it in the app.');
    if (ok) { setOpenId(null); setNote(''); }
  }

  return (
    <>
      <div className="tabs">{TABS.map(([k, label]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setOpenId(null); }}>{label}</button>)}</div>
      <div className="scroll">
        <table className="tbl" style={{ minWidth: 720 }}>
          <thead><tr><th>Request</th><th>Tree</th><th>Need</th><th>Age</th><th>Priority</th><th>Status</th><th>Crew</th><th></th></tr></thead>
          <tbody>
            {list.length ? list.map((x) => {
              const t = trees.find((tt) => tt.id === x.tree_id);
              const pr = helpPri(x);
              return (
                <React.Fragment key={x.id}>
                  <tr>
                    <td><b>{x.code}</b></td>
                    <td>{t?.code}{t ? ' · ' + spById(t.species)?.en : ''}<span className="sub">{t ? (LOC(t.loc)?.en + ' · ' + t.owner) : ''}{x.phone ? ' · ' + x.phone : ''}</span></td>
                    <td>{I18N.en['h_' + x.type]}{x.urgent && <> <span className="chip bad">Urgent</span></>}{x.note && <span className="sub">{x.note}</span>}</td>
                    <td>{daysAgo(x.created_at)}d</td>
                    <td>{x.status === 'resolved' ? '' : <span className={'chip ' + PRIC[pr]}>{pr}</span>}</td>
                    <td><span className={'chip ' + (x.status === 'resolved' ? 'good' : x.status === 'assigned' ? 'leaf' : 'warn')}>{I18N.en['hs_' + x.status]}</span></td>
                    <td>{x.status === 'resolved'
                      ? <span className="tiny">{x.assignee || ''}</span>
                      : <select className="sel" value={x.assignee || ''} aria-label="Assign crew" disabled={busy} onChange={(e) => assign(x.id, e.target.value)}>
                          <option value="">Assign crew</option>{CREWS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>}
                    </td>
                    <td>{x.status === 'resolved' ? '' : <button className="btn sm ghost" onClick={() => { setOpenId(openId === x.id ? null : x.id); setNote(''); }}>{openId === x.id ? 'Close' : 'Resolve'}</button>}</td>
                  </tr>
                  {openId === x.id && (
                    <tr><td colSpan={8}>
                      <div className="btns" style={{ alignItems: 'flex-start' }}>
                        <textarea className="txa" style={{ maxWidth: 420 }} placeholder="What was done?" aria-label="What was done?" value={note} onChange={(e) => setNote(e.target.value)} />
                        <button className="btn sm" disabled={busy} onClick={() => resolve(x.id)}>Mark resolved</button>
                      </div>
                    </td></tr>
                  )}
                  {openId !== x.id && x.resolved_note && <tr><td colSpan={8} className="tiny">{x.resolved_note}</td></tr>}
                </React.Fragment>
              );
            }) : <tr><td colSpan={8} className="muted">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
