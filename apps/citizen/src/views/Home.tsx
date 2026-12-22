import React from 'react';
import { useData } from '@shared/store';
import { useLang } from '../ctx';
import type { Tab } from '../App';
import { deviceId } from '@shared/device';
import { nextWindow, cutoff, DAY, longBatch, hiBatch } from '@shared/reference';
import { treeState, lastU, daysAgo, fd } from '@shared/domain';
import { Icon } from '@shared/components/ui';

export function Home({ onTab }: { onTab: (t: Tab) => void }) {
  const { t, lang, nm } = useLang();
  const { reqs, trees, spById } = useData();
  const did = deviceId();
  const w = nextWindow(Date.now());
  const dl = Math.max(0, Math.ceil((cutoff(w) - Date.now()) / DAY));
  const mine = trees.filter((x) => x.device_id === did);
  const late = mine.find((x) => treeState(x) === 'silent');

  return (
    <>
      <h1 className="ph1">{t('hello')}{mine.length || reqs.some((r) => r.device_id === did) ? '' : ''}</h1>
      <p className="muted" style={{ margin: 0 }}>{t('tag')}</p>

      <div className="win">
        <small>{t('win')}</small>
        <div className="wm">{lang === 'hi' ? hiBatch(w) : longBatch(w)}</div>
        <small>{t('applyBy')} {fd(cutoff(w))} · {dl} {t('daysLeft')}</small>
        <br />
        <button className="btn" onClick={() => onTab('apply')}>{t('applyCta')}</button>
      </div>

      {late && (() => {
        const sp = spById(late.species);
        return (
          <div className="nudge">
            <b>{sp ? nm(sp) : ''} {t('nudgeT')}</b>
            {t('nudgeB', daysAgo(lastU(late).ts))}
            <div style={{ marginTop: 8 }}>
              <button className="btn sm" onClick={() => onTab('trees')}>{t('nav_trees')}</button>
            </div>
          </div>
        );
      })()}

      <div className="trio">
        <div><b>{trees.length}</b><span>{t('s_planted_c')}</span></div>
        <div><b>{reqs.filter((r) => r.batch === w).length}</b><span>{t('s_reqs')}</span></div>
        <div><b>{mine.length}</b><span>{t('s_mine')}</span></div>
      </div>

      <h2 style={{ fontSize: 19 }}>{t('how')}</h2>
      <ol className="how">
        {[1, 2, 3, 4].map((i) => (
          <li key={i}><b>{i}</b><span>{t('how' + i)}</span></li>
        ))}
      </ol>
      <p className="tiny" style={{ marginTop: 16 }}><Icon name="check" /> Raipur Forest Department · Van Vibhag</p>
    </>
  );
}
