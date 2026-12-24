import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import type { NavSeed } from '../App';
import { activeReqs, hotCells, allBatches, count, Cell } from '@shared/domain';
import { bulkSetStatus } from '@shared/api';
import { RaipurMap, MapPoint } from '@shared/components/RaipurMap';
import { ZoningSheets } from '@shared/components/ZoningSheets';
import { Icon } from '@shared/components/ui';
import { DP2031, inMap, GRIDS, STC } from '@shared/reference';
import { Boxes, Fold } from '../ui';
import { useL } from '../lang';
import type { Request } from '@shared/types';

function CellDetail({ c, onApprove }: { c: Cell; onApprove: (ids: string[]) => void }) {
  const { spById } = useData();
  const { tx, nm, loc, word } = useL();
  const recv = c.list.filter((r) => r.status === 'received');
  const mix: Record<string, number> = {};
  c.list.forEach((r) => r.items.forEach((i) => { mix[i.species] = (mix[i.species] || 0) + i.qty; }));
  return (
    <div className="panel" style={{ marginTop: 12 }}>
      <h2 className="hc-title"><Icon name="pin" />{c.loc ? loc(c.loc.id) : ''}</h2>
      <div className="opts">{Object.keys(mix).map((k) => <span className="chip leaf" key={k}>{nm(spById(k)) || k} × {mix[k]}</span>)}</div>
      <ul className="list">
        {c.list.slice(0, 12).map((r) => (
          <li key={r.id}><span><b>{r.name}</b><span className="tiny"> · {tx(count(r.total, 'tree'), `${r.total} पेड़`)}</span></span><span className={'chip ' + STC[r.status]}>{word('s_' + r.status)}</span></li>
        ))}
      </ul>
      {c.list.length > 12 && <div className="tiny">+ {c.list.length - 12}</div>}
      {recv.length > 0 && <button className="btn block" onClick={() => onApprove(recv.map((r) => r.id))}>✓ {tx(`Approve ${count(recv.length, 'new request')}`, `${recv.length} नए आवेदन स्वीकार करें`)}</button>}
    </div>
  );
}

export function DemandMap({ seed }: { seed: NavSeed }) {
  const { reqs } = useData();
  const { tx, hi, loc, batch } = useL();
  const { run } = useAction(hi);
  const [show, setShow] = useState('active');
  const [mapBatch, setMapBatch] = useState('all');
  const [cell, setCell] = useState<string | null>(seed.mapCell || null);
  const [zoning, setZoning] = useState(false);
  const [sheets, setSheets] = useState(false);

  const inBatch = mapBatch === 'all' ? reqs : reqs.filter((r) => r.batch === mapBatch);
  const sets: Record<string, Request[]> = {
    active: activeReqs(inBatch),
    planted: inBatch.filter((r) => r.status === 'planted'),
    all: inBatch.filter((r) => r.status !== 'rejected'),
  };
  const list = sets[show];
  const trees = (l: Request[]) => l.reduce((a, r) => a + r.total, 0);
  const cells = hotCells(list);
  const outside = list.filter((r) => !inMap(r.lat, r.lng, GRIDS.raipur)).length;
  const sel = cells.find((c) => c.k === cell);
  const pts: MapPoint[] = list.map((r) => ({ lat: r.lat, lng: r.lng, cls: r.status, title: `${r.code} · ${r.name}` }));
  const approve = (ids: string[]) => run(() => bulkSetStatus(ids, 'approved'), tx('Approved', 'स्वीकार हुआ'));

  return (
    <>
      <Boxes value={show} onPick={(k) => { setShow(k); setCell(null); }} items={[
        ['active', 'list', tx('Waiting', 'इंतज़ार में'), trees(sets.active)],
        ['planted', 'tree', tx('Planted', 'लग चुके'), trees(sets.planted)],
        ['all', 'pin', tx('All', 'सब'), trees(sets.all)],
      ]} />
      {outside > 0 && <p className="err">{tx(`${count(outside, 'request')} outside Raipur. See Requests.`, `${outside} आवेदन रायपुर से बाहर। आवेदन देखें।`)}</p>}

      <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', alignItems: 'start' }}>
        <div>
          <RaipurMap hi={hi} overlay={zoning ? { ...DP2031.core, opacity: 0.55 } : null} cells={cells} sel={cell} points={pts}
            label={tx('Demand map of Raipur', 'रायपुर का मांग नक्शा')} onCell={(k) => setCell(cell === k ? null : k)} />
          <p className="tiny">{tx('Number in a circle = trees wanted there.', 'गोले की संख्या = वहाँ कितने पेड़ चाहिए।')}</p>
          {sel && <CellDetail c={sel} onApprove={approve} />}
        </div>
        <div>
          <div className="panel">
            <h2 className="hc-title"><Icon name="pin" />{tx('Most wanted in', 'सबसे ज़्यादा मांग')}</h2>
            {cells.length ? cells.slice(0, 8).map((c) => (
              <button key={c.k} className={'place' + (c.k === cell ? ' on' : '')} onClick={() => setCell(c.k)}>
                <span>{c.loc ? loc(c.loc.id) : ''}</span>
                <span className="bar"><u style={{ width: Math.round(c.trees / cells[0].trees * 100) + '%' }} /></span>
                <b>{c.trees}</b>
              </button>
            )) : <p className="muted">{tx('Nothing to show.', 'दिखाने को कुछ नहीं।')}</p>}
          </div>
          <Fold icon="edit" title={tx('More options', 'और विकल्प')}>
            <div className="field"><label htmlFor="dm-w">{tx('Planting time', 'रोपण समय')}</label>
              <select id="dm-w" className="sel" value={mapBatch} onChange={(e) => { setMapBatch(e.target.value); setCell(null); }}>
                <option value="all">{tx('All', 'सभी')}</option>{allBatches(reqs).map((b) => <option key={b} value={b}>{batch(b)}</option>)}
              </select>
            </div>
            <label className="zswitch"><input type="checkbox" checked={zoning} onChange={(e) => setZoning(e.target.checked)} /><span>{tx('Show land use (DP-2031)', 'भू-उपयोग दिखाएँ (DP-2031)')}</span></label>
            <button type="button" className="btn block ghost" style={{ marginTop: 10 }} onClick={() => setSheets(true)}>{tx('Land use sheets', 'भू-उपयोग नक्शे')} ↗</button>
          </Fold>
        </div>
      </div>
      {sheets && <ZoningSheets hi={hi} onClose={() => setSheets(false)} />}
    </>
  );
}
