import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import type { NavSeed } from '../App';
import { activeReqs, hotCells, allBatches, Cell } from '@shared/domain';
import { bulkSetStatus } from '@shared/api';
import { MapSVG, MapPoint } from '@shared/components/MapSVG';
import { ZoningSheets } from '@shared/components/ZoningSheets';
import type { Request } from '@shared/types';
import { I18N } from '@shared/i18n';
import { LOC, DP2031, inMap, GRIDS, Area } from '@shared/reference';

const STC: Record<string, string> = { received: 'info', approved: 'leaf', pit_dug: 'soil', planted: 'good', rejected: 'bad' };

function CellDetail({ c, onApprove }: { c: Cell; onApprove: (ids: string[]) => void }) {
  const { spById } = useData();
  const mix: Record<string, number> = {};
  c.list.forEach((r) => r.items.forEach((i) => { mix[i.species] = (mix[i.species] || 0) + i.qty; }));
  const keys = Object.keys(mix).sort((a, b) => mix[b] - mix[a]);
  const mx = mix[keys[0]] || 1;
  const recv = c.list.filter((r) => r.status === 'received');
  return (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12 }}>
      <h3 style={{ fontSize: 16 }}>Near {c.loc?.en}</h3>
      <div className="tiny">{c.n} requests · {c.trees} trees · cell {c.lat.toFixed(3)}°N, {c.lng.toFixed(3)}°E</div>
      <div className="mix">
        {keys.map((k) => (
          <div key={k}><span>{spById(k)?.en.split(' ')[0] || k}</span><i style={{ width: Math.round(mix[k] / mx * 100) + '%' }} /><b>{mix[k]}</b></div>
        ))}
      </div>
      <div className="btns" style={{ marginBottom: 10 }}>
        <button className="btn sm" disabled={!recv.length} onClick={() => onApprove(recv.map((r) => r.id))}>Approve {recv.length} received here</button>
      </div>
      <ul className="list">
        {c.list.slice(0, 12).map((r) => (
          <li key={r.id}><span><b>{r.code}</b> {r.name}<span className="tiny"> · {r.total} trees</span></span><span className={'chip ' + STC[r.status]}>{I18N.en['s_' + r.status]}</span></li>
        ))}
      </ul>
      {c.list.length > 12 && <div className="tiny">and {c.list.length - 12} more</div>}
    </div>
  );
}

export function DemandMap({ seed }: { seed: NavSeed }) {
  const { reqs } = useData();
  const { run } = useAction();
  const [mapStatus, setMapStatus] = useState<'active' | 'planted' | 'all'>('active');
  const [mapBatch, setMapBatch] = useState('all');
  const [minTrees, setMinTrees] = useState(8);
  const [cell, setCell] = useState<string | null>(seed.mapCell || null);
  const [zoning, setZoning] = useState(false);
  const [zoningOp, setZoningOp] = useState(0.55);
  const [sheets, setSheets] = useState(false);

  const [area, setArea] = useState<Area>('city');
  let list: Request[] = reqs;
  if (mapStatus === 'active') list = activeReqs(reqs);
  else if (mapStatus === 'planted') list = reqs.filter((r) => r.status === 'planted');
  else list = reqs.filter((r) => r.status !== 'rejected');
  if (mapBatch !== 'all') list = list.filter((r) => r.batch === mapBatch);

  const cells = hotCells(list, GRIDS[area]);
  const outside = list.filter((r) => !inMap(r.lat, r.lng, GRIDS[area])).length;
  const hot = cells.filter((c) => c.trees >= minTrees);
  const sel = cells.find((c) => c.k === cell);
  const pts: MapPoint[] = list.map((r) => ({ lat: r.lat, lng: r.lng, cls: r.status, title: `${r.code} · ${r.total} trees · ${r.name}` }));

  const approve = (ids: string[]) => run(() => bulkSetStatus(ids, 'approved'), 'Approved');

  return (
    <>
      <div className="filters">
        <div className="seg" role="group" aria-label="Map area">
          {(['city', 'district'] as Area[]).map((a) => (
            <button type="button" key={a} className={area === a ? 'on' : ''} aria-pressed={area === a}
              onClick={() => { setArea(a); setCell(null); }}>{a === 'city' ? 'City' : 'District'}</button>
          ))}
        </div>
        <div className="field"><label htmlFor="dm-s">Show</label>
          <select id="dm-s" className="sel" value={mapStatus} onChange={(e) => { setMapStatus(e.target.value as any); setCell(null); }}>
            <option value="active">Open demand</option><option value="planted">Already planted</option><option value="all">Everything except rejected</option>
          </select>
        </div>
        <div className="field"><label htmlFor="dm-w">Planting window</label>
          <select id="dm-w" className="sel" value={mapBatch} onChange={(e) => { setMapBatch(e.target.value); setCell(null); }}>
            <option value="all">All windows</option>{allBatches(reqs).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="dm-t">Hotspot threshold</label>
          <select id="dm-t" className="sel" value={minTrees} onChange={(e) => setMinTrees(+e.target.value)}>
            {[4, 6, 8, 10, 12, 15].map((n) => <option key={n} value={n}>{n}+ trees per cell</option>)}
          </select>
        </div>
        <div className="field"><label>DP-2031 zoning</label>
          <div className="zonerow">
            <label className="zswitch">
              <input type="checkbox" checked={zoning} onChange={(e) => setZoning(e.target.checked)} />
              <span>Show land use</span>
            </label>
            {zoning && (
              <input type="range" min={0.2} max={1} step={0.05} value={zoningOp}
                onChange={(e) => setZoningOp(+e.target.value)} aria-label="Zoning opacity" />
            )}
            <button type="button" className="btn sm ghost" onClick={() => setSheets(true)}>Sheets ↗</button>
          </div>
        </div>
      </div>

      {outside > 0 && (
        <p className="err">{outside} request(s) are outside this map. {area === 'city' ? 'Switch to District.' : 'Find them under Requests.'}</p>
      )}

      <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', alignItems: 'start' }}>
        <div>
          <MapSVG area={area} overlay={zoning ? { ...DP2031.core, opacity: zoningOp } : null} cells={cells} minTrees={minTrees} sel={cell} cellAct points={pts} label={'Demand grid for Raipur ' + area} onCell={(k) => setCell(cell === k ? null : k)} />
          <div className="legend">
            <span><i className="sq" />Demand per {area === 'city' ? '1.1 km' : '8 km'} grid cell (darker is more trees)</span>
            <span><i style={{ background: 'var(--info)' }} />Received</span>
            <span><i style={{ background: 'var(--leaf)' }} />Approved</span>
            <span><i style={{ background: 'var(--soil)' }} />Pit dug</span>
            <span><i style={{ background: 'var(--good)' }} />Planted</span>
            {zoning && <span><i className="sq" style={{ background: 'linear-gradient(90deg,#9b59b6,#e98a2b,#f4d03f)' }} />DP-2031 land use (under grid)</span>}
          </div>
        </div>
        <div>
          <div className="panel">
            <h2>Hotspots ({hot.length})</h2>
            {hot.length ? (
              <div className="hs">
                {hot.slice(0, 8).map((c, i) => (
                  <button key={c.k} className={c.k === cell ? 'on' : ''} onClick={() => setCell(c.k)}>
                    <span className="rk">{i + 1}</span><span>Near {c.loc?.en}<span className="tiny"> · {c.n} requests</span></span><b>{c.trees}</b>
                  </button>
                ))}
              </div>
            ) : <p className="muted">No cell reaches {minTrees} trees with these filters. Lower the threshold.</p>}
            {sel ? <CellDetail c={sel} onApprove={approve} /> : <p className="tiny">Select a cell on the map or a hotspot above to see its requests.</p>}
          </div>
        </div>
      </div>
      {sheets && <ZoningSheets onClose={() => setSheets(false)} />}
    </>
  );
}
