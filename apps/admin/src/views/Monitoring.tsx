import React, { useState } from 'react';
import { useData } from '@shared/store';
import type { NavSeed } from '../App';
import { treeState, lastU, daysAgo } from '@shared/domain';
import { Photo } from '@shared/components/Photo';
import { RaipurMap, MapPoint } from '@shared/components/RaipurMap';
import { HeightChart } from '@shared/components/HeightChart';
import { Icon } from '@shared/components/ui';
import { Boxes } from '../ui';
import { useL } from '../lang';
import type { Tree } from '@shared/types';

const CHIPC: Record<string, string> = { thriving: 'good', ok: 'leaf', stressed: 'warn', dying: 'bad', dead: 'bad', silent: '' };
const SEVERITY: Record<string, number> = { dead: 0, dying: 1, stressed: 2, silent: 3, ok: 4, thriving: 5 };
// which tree states each box shows
const GROUP: Record<string, string[]> = {
  all: ['thriving', 'ok', 'stressed', 'dying', 'dead', 'silent'],
  healthy: ['thriving', 'ok'], stressed: ['stressed', 'dying'], silent: ['silent'], dead: ['dead'],
};

function TreeDetail({ tree, onClose }: { tree: Tree; onClose: () => void }) {
  const { spById } = useData();
  const { tx, hi, nm, loc, word, date, short, cond } = useL();
  const st = treeState(tree);
  return (
    <div className="panel" id="tree-detail" style={{ marginTop: 12 }}>
      <div className="row">
        <div><h2 style={{ margin: 0 }}>{nm(spById(tree.species))} · {tree.code}</h2><div className="tiny">{tree.owner} · {loc(tree.loc)} · {tx('planted', 'लगाया')} {date(tree.planted_on)}</div></div>
        <button className="btn sm ghost" onClick={onClose} aria-label={tx('Close', 'बंद करें')}>✕</button>
      </div>
      <span className={'chip ' + CHIPC[st]}>{cond(st)}</span>
      <HeightChart tree={tree} hi={hi} />
      <div className="tl">
        {tree.updates.slice().reverse().slice(0, 6).map((u) => (
          <div key={u.id}>
            <span className="tiny">{short(u.ts)}</span>
            <span><b>{u.height_cm} cm</b> · {word('c_' + u.cond)} · {u.by === 'dept' ? tx('team', 'टीम') : tx('citizen', 'नागरिक')}
              {u.note && <><br />{u.note}</>}
              {u.photo && <><br /><Photo src={u.photo} alt={tx('Photo from citizen', 'नागरिक की फोटो')} /></>}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Monitoring({ seed }: { seed: NavSeed }) {
  const { trees, spById } = useData();
  const { tx, hi, nm, loc, cond, city, ago } = useL();
  const [area, setArea] = useState('all');
  const [group, setGroup] = useState(seed.monCond || 'all');
  const [picked, setPicked] = useState<string | null>(null);

  const count = (g: string) => trees.filter((t) => GROUP[g].includes(treeState(t))).length;
  const list = trees.filter((t) => GROUP[group].includes(treeState(t)) && (area === 'all' || t.loc === area))
    .sort((a, b) => SEVERITY[treeState(a)] - SEVERITY[treeState(b)]);
  const sel = trees.find((t) => t.id === picked);
  const pts: MapPoint[] = list.map((t) => {
    const s = treeState(t);
    return { lat: t.lat, lng: t.lng, cls: s, id: t.id, clickable: true, title: `${t.code} · ${nm(spById(t.species))} · ${cond(s)}` };
  });
  function pick(id: string) {
    setPicked(id);
    setTimeout(() => document.getElementById('tree-detail')?.scrollIntoView({ behavior: 'smooth' }), 50);
  }

  return (
    <>
      <Boxes value={group} onPick={setGroup} items={[
        ['all', 'tree', tx('All trees', 'सभी पेड़'), count('all')],
        ['healthy', 'check', tx('Healthy', 'अच्छे'), count('healthy')],
        ['stressed', 'drop', tx('Weak', 'कमज़ोर'), count('stressed')],
        ['silent', 'cam', tx('No update', 'खबर नहीं'), count('silent')],
        ['dead', 'close', tx('Dried', 'सूखे'), count('dead')],
      ]} />
      <label className="inline" style={{ margin: '0 0 10px' }}><Icon name="pin" />
        <select className="sel" aria-label={tx('Area', 'इलाका')} value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="all">{tx('All areas', 'सभी इलाके')}</option>{city.locs.map((x) => <option key={x.id} value={x.id}>{nm(x)}</option>)}
        </select>
      </label>
      <RaipurMap hi={hi} points={pts} label={tx('Planted trees', 'लगे हुए पेड़')} onPoint={pick} />
      {sel && <TreeDetail tree={sel} onClose={() => setPicked(null)} />}

      {!list.length && <p className="empty"><Icon name="tree" />{tx('No trees here.', 'यहाँ कोई पेड़ नहीं।')}</p>}
      {list.length > 80 && <p className="tiny">{tx('Showing 80 trees that need attention most.', 'सबसे ज़रूरी 80 पेड़ दिख रहे हैं।')}</p>}
      <div className="cardgrid">
        {list.slice(0, 80).map((t) => {
          const u = lastU(t), s = treeState(t);
          return (
            <button type="button" className={'card pick' + (t.id === picked ? ' on' : '')} key={t.id} onClick={() => pick(t.id)}>
              <div className="head">
                <i className={'badge ' + CHIPC[s]}><Icon name="tree" /></i>
                <div><h3>{nm(spById(t.species))}</h3><div className="tiny">{t.owner} · {loc(t.loc)}</div></div>
                <span className={'chip ' + CHIPC[s]}>{cond(s)}</span>
              </div>
              <div className="tiny">{u.height_cm} cm · {tx('updated', 'अपडेट')} {ago(daysAgo(u.ts))}</div>
            </button>
          );
        })}
      </div>
    </>
  );
}
