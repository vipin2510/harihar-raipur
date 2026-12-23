import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import type { NavSeed } from '../App';
import { allBatches, itemsText, fds } from '@shared/domain';
import { LOC, SITE } from '@shared/reference';
import { setRequestStatus, setRequestBatch } from '@shared/api';
import { I18N } from '@shared/i18n';
import type { ReqStatus } from '@shared/types';

const STATUSES: ReqStatus[] = ['received', 'approved', 'pit_dug', 'planted', 'rejected'];
const STC: Record<string, string> = { received: 'info', approved: 'leaf', pit_dug: 'soil', planted: 'good', rejected: 'bad' };

export function Requests({ seed }: { seed: NavSeed }) {
  const { reqs, spById } = useData();
  const { busy, run } = useAction();
  const [status, setStatus] = useState(seed.reqStatus || 'all');
  const [batch, setBatch] = useState('all');
  const [loc, setLoc] = useState('all');
  const [q, setQ] = useState('');

  const query = q.trim().toLowerCase();
  const list = reqs.filter((r) =>
    (status === 'all' || r.status === status) &&
    (batch === 'all' || r.batch === batch) &&
    (loc === 'all' || r.loc === loc) &&
    (!query || (r.code + ' ' + r.name + ' ' + r.phone + ' ' + r.addr).toLowerCase().includes(query))
  );
  const wins = allBatches(reqs);

  const act = (id: string, s: ReqStatus) => run(() => setRequestStatus(id, s));
  const changeBatch = (id: string, b: string) => run(() => setRequestBatch(id, b));

  return (
    <>
      <div className="filters">
        <div className="field"><label htmlFor="rq-q">Search</label><input id="rq-q" type="search" className="inp" value={q} placeholder="code, name, phone or address" onChange={(e) => setQ(e.target.value)} /></div>
        <div className="field"><label htmlFor="rq-s">Status</label>
          <select id="rq-s" className="sel" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All</option>{STATUSES.map((s) => <option key={s} value={s}>{I18N.en['s_' + s]}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="rq-w">Window</label>
          <select id="rq-w" className="sel" value={batch} onChange={(e) => setBatch(e.target.value)}>
            <option value="all">All</option>{wins.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="rq-l">Locality</label>
          <select id="rq-l" className="sel" value={loc} onChange={(e) => setLoc(e.target.value)}>
            <option value="all">All</option>{reqs.length ? Array.from(new Set(reqs.map((r) => r.loc))).map((id) => <option key={id} value={id}>{LOC(id)?.en || id}</option>) : null}
          </select>
        </div>
      </div>

      <div className="tiny" style={{ marginBottom: 6 }}>{list.length} requests{list.length > 120 ? ' · showing the newest 120, filter to see the rest' : ''}</div>
      <div className="scroll">
        <table className="tbl">
          <thead><tr><th>Code</th><th>Applicant</th><th>Place</th><th>Trees</th><th>Window</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {!list.length && <tr><td colSpan={7} className="muted">No requests match these filters.</td></tr>}
            {list.slice(0, 120).map((r) => (
              <tr key={r.id}>
                <td><b>{r.code}</b><span className="sub">{fds(r.created_at)}</span></td>
                <td>{r.name}<span className="sub">{r.phone}</span></td>
                <td>{LOC(r.loc)?.en}<span className="sub">{SITE(r.site)?.en} · {r.addr}</span></td>
                <td>{r.total}<span className="sub">{itemsText(r, spById)}</span></td>
                <td>{r.status === 'planted' ? r.batch : (
                  <select className="sel" value={r.batch} aria-label="Planting window" disabled={busy} onChange={(e) => changeBatch(r.id, e.target.value)}>
                    {wins.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                )}</td>
                <td><span className={'chip ' + STC[r.status]}>{I18N.en['s_' + r.status]}</span></td>
                <td><div className="btns">
                  {r.status === 'received' && <>
                    <button className="btn sm" disabled={busy} onClick={() => act(r.id, 'approved')}>Approve</button>
                    <button className="btn sm ghost" disabled={busy} onClick={() => act(r.id, 'rejected')}>Reject</button>
                  </>}
                  {r.status === 'approved' && <button className="btn sm ghost" disabled={busy} onClick={() => act(r.id, 'rejected')}>Reject</button>}
                  {r.status === 'rejected' && <button className="btn sm ghost" disabled={busy} onClick={() => act(r.id, 'received')}>Reopen</button>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
