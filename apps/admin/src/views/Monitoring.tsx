import React, { useState } from 'react';
import { useData } from '@shared/store';
import type { NavSeed } from '../App';
import { treeState, lastU, daysAgo, fd, fds } from '@shared/domain';
import { ALL_LOCS, LOC, DSTATE, BLOCKS, Area } from '@shared/reference';
import { Photo } from '@shared/components/Photo';
import { MapSVG, MapPoint } from '@shared/components/MapSVG';
import { HeightChart } from '@shared/components/HeightChart';
import { I18N } from '@shared/i18n';
import type { Tree } from '@shared/types';

const CHIPC: Record<string, string> = { thriving: 'good', ok: 'leaf', stressed: 'warn', dying: 'bad', dead: 'bad', silent: '' };
const SEVERITY: Record<string, number> = { dead: 0, dying: 1, stressed: 2, silent: 3, ok: 4, thriving: 5 };

function TreeDetail({ tree }: { tree: Tree }) {
  const { spById } = useData();
  const st = treeState(tree);
  const sp = spById(tree.species);
  return (
    <>
      <div className="row">
        <div><h2 style={{ margin: 0 }}>{tree.code} · {sp?.en}</h2><div className="tiny">{tree.owner} · {LOC(tree.loc)?.en} · planted {fd(tree.planted_on)}</div></div>
        <span className={'chip ' + CHIPC[st]}>{DSTATE[st]}</span>
      </div>
      <HeightChart tree={tree} />
      <div className="tl">
        {tree.updates.slice().reverse().slice(0, 6).map((u) => (
          <div key={u.id}>
            <span className="tiny">{fds(u.ts)}</span>
            <span><b>{u.height_cm} cm</b> · {I18N.en['c_' + u.cond]} · {u.by === 'dept' ? 'crew' : 'citizen'}
              {u.note && <><br />{u.note}</>}
              {u.photo && <><br /><Photo src={u.photo} alt="Photo from citizen" /></>}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export function Monitoring({ seed }: { seed: NavSeed }) {
  const { trees, spById } = useData();
  const [loc, setLoc] = useState('all');
  const [st, setSt] = useState(seed.monCond || 'all');
  const [monTree, setMonTree] = useState<string | null>(null);

  const list = trees.filter((t) => {
    const s = treeState(t);
    return (loc === 'all' || t.loc === loc) && (st === 'all' || s === st || (st === 'stressed' && s === 'dying'));
  }).sort((a, b) => SEVERITY[treeState(a)] - SEVERITY[treeState(b)]);

  const area: Area = BLOCKS.some((b) => b.id === loc) || list.some((t) => BLOCKS.some((b) => b.id === t.loc)) ? 'district' : 'city';
  const alive = trees.filter((t) => treeState(t) !== 'dead').length;
  const sel = trees.find((t) => t.id === monTree);
  const pts: MapPoint[] = list.map((t) => {
    const s = treeState(t);
    return { lat: t.lat, lng: t.lng, cls: s, r: 5, id: t.id, clickable: true, title: `${t.code} · ${spById(t.species)?.en} · ${DSTATE[s]}` };
  });

  return (
    <>
      <div className="kpis">
        <div className="kpi"><span>Trees planted</span><b>{trees.length}</b><small>across all sites</small></div>
        <div className="kpi"><span>Survival</span><b>{trees.length ? Math.round(alive / trees.length * 100) + '%' : '—'}</b><small>{trees.length - alive} dead</small></div>
        <div className="kpi"><span>Silent 30+ days</span><b>{trees.filter((t) => treeState(t) === 'silent').length}</b><small>no citizen update</small></div>
        <div className="kpi"><span>Stressed or drying</span><b>{trees.filter((t) => { const s = treeState(t); return s === 'stressed' || s === 'dying'; }).length}</b><small>reported by citizens</small></div>
      </div>

      <div className="filters">
        <div className="field"><label htmlFor="mo-l">Locality</label>
          <select id="mo-l" className="sel" value={loc} onChange={(e) => setLoc(e.target.value)}>
            <option value="all">All</option>{ALL_LOCS.map((x) => <option key={x.id} value={x.id}>{x.en}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="mo-c">Condition</label>
          <select id="mo-c" className="sel" value={st} onChange={(e) => setSt(e.target.value)}>
            <option value="all">All</option>{Object.keys(DSTATE).map((k) => <option key={k} value={k}>{DSTATE[k]}{k === 'stressed' ? ' (incl. drying)' : ''}</option>)}
          </select>
        </div>
      </div>

      <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,420px),1fr))', alignItems: 'start' }}>
        <div>
          <MapSVG area={area} points={pts} label="Planted trees by condition" onPoint={(id) => setMonTree(id)} />
          <div className="legend">
            {['thriving', 'stressed', 'dying', 'silent'].map((k) => (
              <span key={k}><i className={'pt-' + k} style={{ background: `var(--${k === 'thriving' ? 'good' : k === 'stressed' ? 'warn' : k === 'dying' ? 'bad' : 'mute'})` }} />{k === 'dying' ? 'Drying or dead' : DSTATE[k]}</span>
            ))}
          </div>
        </div>
        <div className="panel">
          {sel ? <TreeDetail tree={sel} /> : <><h2>Tree detail</h2><p className="muted">Select a tree on the map or in the table to see its growth curve, photos and notes.</p></>}
        </div>
      </div>

      <div className="sec">
        <h2>Trees ({list.length})</h2>
        {list.length > 80 && <p className="tiny">Showing the 80 that need attention most. Filter to see the rest.</p>}
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>Tree</th><th>Where</th><th>Owner</th><th className="num">Age</th><th className="num">Height</th><th>Last update</th><th>Condition</th></tr></thead>
            <tbody>
              {list.slice(0, 80).map((t) => {
                const u = lastU(t), s = treeState(t);
                return (
                  <tr key={t.id} className={t.id === monTree ? 'sel' : ''} style={{ cursor: 'pointer' }} onClick={() => setMonTree(t.id)} tabIndex={0}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMonTree(t.id); } }}>
                    <td><b>{t.code}</b><span className="sub">{spById(t.species)?.en}</span></td>
                    <td>{LOC(t.loc)?.en}</td><td>{t.owner}</td>
                    <td className="num">{daysAgo(t.planted_on)}d</td><td className="num">{u.height_cm} cm</td>
                    <td>{daysAgo(u.ts)} days ago<span className="sub">{u.by === 'dept' ? 'crew' : 'citizen'}</span></td>
                    <td><span className={'chip ' + CHIPC[s]}>{DSTATE[s]}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
