import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import type { NavSeed } from '../App';
import { allBatches, itemsText } from '@shared/domain';
import { SITE, STC } from '@shared/reference';
import { setRequestStatus, setRequestBatch } from '@shared/api';
import { useL } from '../lang';
import { Icon } from '@shared/components/ui';
import type { ReqStatus } from '@shared/types';

const STATUSES: ReqStatus[] = ['received', 'approved', 'pit_dug', 'planted', 'rejected'];

export function Requests({ seed }: { seed: NavSeed }) {
  const { reqs, spById } = useData();
  const { tx, hi, nm, loc, word, short, batch, city } = useL();
  const { busy, run } = useAction(hi);
  const [status, setStatus] = useState(seed.reqStatus || 'received');
  const [win, setWin] = useState('all');
  const [area, setArea] = useState('all');
  const [q, setQ] = useState('');

  const query = q.trim().toLowerCase();
  const list = reqs.filter((r) =>
    (status === 'all' || r.status === status) &&
    (win === 'all' || r.batch === win) &&
    (area === 'all' || r.loc === area) &&
    (!query || (r.code + ' ' + r.name + ' ' + r.phone + ' ' + r.addr).toLowerCase().includes(query))
  );
  const wins = allBatches(reqs);

  const act = (id: string, s: ReqStatus) => run(() => setRequestStatus(id, s));
  const reject = (id: string, name: string) => {
    if (window.confirm(tx(`Reject the request of ${name}?`, `${name} का आवेदन अस्वीकार करें?`))) act(id, 'rejected');
  };

  return (
    <>
      <div className="tabs">
        {[...STATUSES, 'all'].map((s) => (
          <button key={s} className={status === s ? 'on' : ''} onClick={() => setStatus(s)}>
            {s === 'all' ? tx('All', 'सभी') : s === 'received' ? tx('New', 'नए') : word('s_' + s)} ({s === 'all' ? reqs.length : reqs.filter((r) => r.status === s).length})
          </button>
        ))}
      </div>
      <input type="search" className="inp" value={q} aria-label={tx('Search', 'खोजें')} placeholder={tx('Search name or phone', 'नाम या फ़ोन से खोजें')} onChange={(e) => setQ(e.target.value)} />
      <details className="more">
        <summary>{tx('More filters', 'और फ़िल्टर')}</summary>
        <div className="filters">
          <div className="field"><label htmlFor="rq-w">{tx('Planting time', 'रोपण समय')}</label>
            <select id="rq-w" className="sel" value={win} onChange={(e) => setWin(e.target.value)}>
              <option value="all">{tx('All', 'सभी')}</option>{wins.map((b) => <option key={b} value={b}>{batch(b)}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="rq-l">{tx('Area', 'इलाका')}</label>
            <select id="rq-l" className="sel" value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="all">{tx('All', 'सभी')}</option>{city.locs.map((l) => <option key={l.id} value={l.id}>{nm(l)}</option>)}
            </select>
          </div>
        </div>
      </details>

      {!list.length && <p className="muted">{tx('Nothing here.', 'यहाँ कुछ नहीं है।')}</p>}
      {list.length > 120 && <p className="tiny">{tx('Showing the newest 120. Search to find others.', 'नए 120 दिख रहे हैं। बाकी खोजें।')}</p>}
      <div className="cardgrid">
        {list.slice(0, 120).map((r) => (
          <div className="card" key={r.id}>
            <div className="row">
              <div><h3>{r.name}</h3><div className="tiny">{r.code} · {short(r.created_at)}</div></div>
              <span className={'chip ' + STC[r.status]}>{word('s_' + r.status)}</span>
            </div>
            <p className="big">{itemsText(r, spById, hi)}</p>
            <p className="muted">{[loc(r.loc), nm(SITE(r.site))].filter(Boolean).join(' · ')}<br />{r.addr}</p>
            <div className="contact">
              <a className="btn ghost" href={'tel:' + r.phone}><Icon name="phone" />{tx('Call', 'कॉल')}</a>
              <a className="btn ghost" href={`https://www.google.com/maps/search/?api=1&query=${r.lat},${r.lng}`} target="_blank" rel="noreferrer"><Icon name="pin" />{tx('Map', 'नक्शा')}</a>
            </div>
            {r.status === 'planted' ? <p className="tiny">{batch(r.batch)}</p> : (
              <label className="inline">{tx('Plant in', 'कब लगाएँ')}
                <select className="sel" value={r.batch} disabled={busy} onChange={(e) => run(() => setRequestBatch(r.id, e.target.value))}>
                  {wins.map((b) => <option key={b} value={b}>{batch(b)}</option>)}
                </select>
              </label>
            )}
            {r.status === 'received' && (
              <div className="nav2">
                <button className="btn" disabled={busy} onClick={() => act(r.id, 'approved')}>✓ {tx('Approve', 'स्वीकार')}</button>
                <button className="btn ghost" disabled={busy} onClick={() => reject(r.id, r.name)}>✕ {tx('Reject', 'अस्वीकार')}</button>
              </div>
            )}
            {r.status === 'approved' && <div className="nav2"><button className="btn ghost" disabled={busy} onClick={() => reject(r.id, r.name)}>✕ {tx('Reject', 'अस्वीकार')}</button></div>}
            {r.status === 'rejected' && <div className="nav2"><button className="btn ghost" disabled={busy} onClick={() => act(r.id, 'received')}>{tx('Reopen', 'दोबारा खोलें')}</button></div>}
          </div>
        ))}
      </div>
    </>
  );
}
