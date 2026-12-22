import React, { useState } from 'react';
import { useData } from '@shared/store';
import type { DTab, NavSeed } from '../App';
import { activeReqs, hotCells, treeState, daysAgo, fd } from '@shared/domain';
import { nextWindow, cutoff, batchDate, longBatch, DAY } from '@shared/reference';
import { I18N } from '@shared/i18n';

const STATUSES = ['received', 'approved', 'pit_dug', 'planted', 'rejected'];

export function Overview({ go }: { go: (t: DTab, s?: NavSeed) => void }) {
  const { reqs, trees, helps } = useData();
  const [minTrees] = useState(8);

  const act = activeReqs(reqs);
  const recv = reqs.filter((r) => r.status === 'received').length;
  const demand = act.reduce((a, r) => a + r.total, 0);
  const hot = hotCells(act).filter((c) => c.trees >= minTrees);
  const alive = trees.filter((t) => treeState(t) !== 'dead').length;
  const surv = trees.length ? Math.round(alive / trees.length * 100) : 0;
  const openH = helps.filter((h) => h.status !== 'resolved').length;
  const w = nextWindow(Date.now());
  const wr = reqs.filter((r) => r.batch === w);
  const dl = Math.max(0, Math.ceil((cutoff(w) - Date.now()) / DAY));
  const cnt = (s: string) => wr.filter((r) => r.status === s).length;
  const silent = trees.filter((t) => treeState(t) === 'silent').length;
  const dead = trees.filter((t) => treeState(t) === 'dead').length;
  const stress = trees.filter((t) => { const s = treeState(t); return s === 'stressed' || s === 'dying'; }).length;
  const oldest = helps.filter((h) => h.status === 'open').sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))[0];
  const top = hot.slice(0, 5);

  return (
    <>
      <div className="kpis">
        <div className="kpi"><span>Requests to review</span><b>{recv}</b><small>received, not yet approved</small></div>
        <div className="kpi"><span>Trees in demand</span><b>{demand}</b><small>{act.length} open requests</small></div>
        <div className="kpi"><span>Hotspots</span><b>{hot.length}</b><small>cells with {minTrees}+ trees</small></div>
        <div className="kpi"><span>Survival</span><b>{surv}%</b><small>{alive} of {trees.length} planted trees</small></div>
        <div className="kpi"><span>Open help requests</span><b>{openH}</b><small>{oldest ? 'oldest ' + daysAgo(oldest.created_at) + ' days' : 'none waiting'}</small></div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h2>{longBatch(w)} planting</h2>
          <div className="tiny">Applications close {fd(cutoff(w))} ({dl} days) · planting target {fd(batchDate(w))}</div>
          <div className="sbar">{STATUSES.map((s) => cnt(s) ? <i key={s} className={'s-' + s} style={{ flex: cnt(s) }} /> : null)}</div>
          <div className="legend">{STATUSES.map((s) => <span key={s}><i className={'s-' + s} />{I18N.en['s_' + s]} {cnt(s)}</span>)}</div>
          <div className="btns" style={{ marginTop: 14 }}>
            <button className="btn sm" onClick={() => go('req', { reqStatus: 'received' })}>Review {recv} requests</button>
            <button className="btn sm ghost" onClick={() => go('plan')}>Open planting plan</button>
          </div>
        </div>

        <div className="panel">
          <h2>Top hotspots</h2>
          {top.length ? (
            <ul className="list">
              {top.map((c, i) => (
                <li key={c.k}>
                  <span><b>{i + 1}. Near {c.loc?.en}</b><span className="tiny"> · {c.n} requests</span></span>
                  <span><b>{c.trees}</b> trees <button className="btn sm ghost" onClick={() => go('map', { mapCell: c.k })}>Map</button></span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">No cell reaches the threshold yet.</p>}
        </div>

        <div className="panel">
          <h2>Needs attention</h2>
          <ul className="list">
            <li><span>Trees with no update for 30+ days</span><span className="btns"><b>{silent}</b><button className="btn sm ghost" onClick={() => go('mon', { monCond: 'silent' })}>View</button></span></li>
            <li><span>Stressed or drying trees</span><span className="btns"><b>{stress}</b><button className="btn sm ghost" onClick={() => go('mon', { monCond: 'stressed' })}>View</button></span></li>
            <li><span>Dead trees to replace</span><span className="btns"><b>{dead}</b><button className="btn sm ghost" onClick={() => go('mon', { monCond: 'dead' })}>View</button></span></li>
            <li><span>Open help requests</span><span className="btns"><b>{openH}</b><button className="btn sm ghost" onClick={() => go('help')}>Open</button></span></li>
          </ul>
        </div>
      </div>
    </>
  );
}
