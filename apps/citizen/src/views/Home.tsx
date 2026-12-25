import React from 'react';
import { useData } from '@shared/store';
import { useLang } from '../ctx';
import type { Tab } from '../App';
import { deviceId } from '@shared/device';
import { batchFor, longBatch, hiBatch } from '@shared/reference';
import { treeState, lastU, daysAgo, fd } from '@shared/domain';
import { Icon } from '@shared/components/ui';
import { TreePhoto } from '@shared/components/TreePhoto';

export function Home({ onTab }: { onTab: (t: Tab) => void }) {
  const { t, lang, nm } = useLang();
  const { reqs, trees, species, spById, stats } = useData();
  const did = deviceId();
  // The window an application made today actually joins (same rule as Apply).
  const w = batchFor(Date.now());
  const mine = trees.filter((x) => x.device_id === did);
  const late = mine.find((x) => treeState(x) === 'silent');

  return (
    <>
      <div className="quick">
        {([['apply', 'plus', 'nav_apply'], ['trees', 'tree', 'nav_trees'], ['help', 'help', 'nav_help']] as const).map(([k, icon, label]) => (
          <button key={k} onClick={() => onTab(k)}><i><Icon name={icon} /></i>{t(label)}</button>
        ))}
        <button onClick={() => onTab('trees')}><i><Icon name="cam" /></i>{t('photoQ')}</button>
      </div>

      <div className="win">
        <small>{t('win')}</small>
        <div className="wm">{lang === 'hi' ? hiBatch(w) : longBatch(w)}</div>
        <small>{t('allYear')}</small>
        <br />
        <button className="btn" onClick={() => onTab('apply')}>{t('applyCta')}</button>
      </div>

      {species.length > 0 && (
        <>
          <h2 style={{ fontSize: 19 }}>{t('choices')}</h2>
          <div className="slider">
            {species.map((s) => (
              <button key={s.id} onClick={() => onTab('apply')}>
                <i><TreePhoto id={s.id} /></i>
                <b>{nm(s)}</b>
                <span>{lang === 'hi' ? s.use_hi : s.use_en}</span>
                <em>{t('seeAll')} →</em>
              </button>
            ))}
          </div>
        </>
      )}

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
        <div><b>{reqs.filter((r) => r.device_id === did).length}</b><span>{t('s_myreqs')}</span></div>
        <div><b>{mine.length}</b><span>{t('s_mine')}</span></div>
      </div>
      <p className="tiny citytotal">{t('s_city', stats.planted).replace('{m}', String(stats.season))}</p>

      <h2 id="how" style={{ fontSize: 19 }}>{t('how')}</h2>
      <ol className="how">
        {[1, 2, 3, 4].map((i) => (
          <li key={i}><b>{i}</b><span>{t('how' + i)}</span></li>
        ))}
      </ol>
      <p className="tiny" style={{ marginTop: 16 }}><Icon name="check" /> Raipur Forest Department · Van Vibhag · <a href="/trees/credits.html" target="_blank" rel="noreferrer">Photo credits</a></p>
    </>
  );
}
