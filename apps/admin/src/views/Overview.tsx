import React from 'react';
import { useData } from '@shared/store';
import type { DTab, NavSeed } from '../App';
import { activeReqs, hotCells, treeState } from '@shared/domain';
import { nextWindow } from '@shared/reference';
import { Icon } from '@shared/components/ui';
import { useL } from '../lang';

export function Overview({ go }: { go: (t: DTab, s?: NavSeed) => void }) {
  const { reqs, trees, helps } = useData();
  const { tx, batch, loc } = useL();

  const recv = reqs.filter((r) => r.status === 'received').length;
  const openH = helps.filter((h) => h.status !== 'resolved').length;
  const state = trees.map(treeState);
  const silent = state.filter((s) => s === 'silent').length;
  const weak = state.filter((s) => s === 'stressed' || s === 'dying').length;
  const dead = state.filter((s) => s === 'dead').length;
  const w = nextWindow(Date.now());
  const toPlant = reqs.filter((r) => r.batch === w && (r.status === 'approved' || r.status === 'pit_dug')).reduce((a, r) => a + r.total, 0);
  const top = hotCells(activeReqs(reqs)).slice(0, 3);

  // the day's work: [icon, count, label, open]
  const tasks: [string, number, string, () => void][] = [
    ['list', recv, tx('New requests', 'नए आवेदन'), () => go('req', { reqStatus: 'received' })],
    ['help', openH, tx('Complaints', 'शिकायतें'), () => go('help')],
    ['tree', weak, tx('Weak trees', 'कमज़ोर पेड़'), () => go('mon', { monCond: 'stressed' })],
    ['cam', silent, tx('No update', 'खबर नहीं'), () => go('mon', { monCond: 'silent' })],
  ];

  return (
    <>
      <div className="tasks">
        {tasks.map(([icon, n, label, open]) => (
          <button key={icon} className={n ? 'todo' : ''} onClick={open}>
            <Icon name={icon} /><span>{label}</span><b>{n}</b>
          </button>
        ))}
      </div>

      <div className="homecards">
        <button className="hc" onClick={() => go('plan')}>
          <i><Icon name="plus" /></i>
          <span><b>{tx(`Plant in ${batch(w)}`, `${batch(w)} में लगाने हैं`)}</b></span>
          <strong>{toPlant}</strong><em aria-hidden="true">›</em>
        </button>

        <button className="hc" onClick={() => go('mon')}>
          <i><Icon name="tree" /></i>
          <span>
            <b>{tx('Planted trees', 'लगे हुए पेड़')}</b>
            {trees.length > 0 && <span className="split"><u style={{ flex: trees.length - dead }} /><s style={{ flex: dead }} /></span>}
            <small>{trees.length - dead} {tx('alive', 'हरे')} · {dead} {tx('dried', 'सूखे')}</small>
          </span>
          <strong>{trees.length}</strong><em aria-hidden="true">›</em>
        </button>

        <div className="panel">
          <h2 className="hc-title"><Icon name="pin" />{tx('Most wanted in', 'सबसे ज़्यादा मांग')}</h2>
          {top.length ? top.map((c) => (
            <button key={c.k} className="place" onClick={() => go('map', { mapCell: c.k })}>
              <span>{c.loc ? loc(c.loc.id) : ''}</span>
              <span className="bar"><u style={{ width: Math.round(c.trees / top[0].trees * 100) + '%' }} /></span>
              <b>{c.trees}</b>
            </button>
          )) : <p className="muted">{tx('No open requests.', 'कोई खुला आवेदन नहीं।')}</p>}
        </div>
      </div>
    </>
  );
}
