import React, { useState } from 'react';
import { useData, useAction } from '@shared/store';
import { daysAgo } from '@shared/domain';
import { HELP_PRI, PRIC, CREWS } from '@shared/reference';
import { assignHelp, resolveHelp } from '@shared/api';
import { Photo } from '@shared/components/Photo';
import { Icon } from '@shared/components/ui';
import { Boxes } from '../ui';
import { useL } from '../lang';
import type { HelpRequest } from '@shared/types';

const helpPri = (h: HelpRequest) => (h.urgent ? 'high' : HELP_PRI[h.type]);
const PR_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };
const TYPE_ICON: Record<string, string> = { water: 'drop', manure: 'tree', guard: 'lock', stake: 'lock', replace: 'plus' };

export function HelpDesk() {
  const { helps, trees, spById } = useData();
  const { tx, hi, nm, loc, word, crew, ago } = useL();
  const { busy, run } = useAction(hi);
  const [tab, setTab] = useState('open');
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const todo = helps.filter((h) => h.status !== 'resolved');
  const done = helps.filter((h) => h.status === 'resolved');
  const list = (tab === 'open' ? todo : done).slice().sort((a, b) =>
    (PR_ORDER[helpPri(a)] - PR_ORDER[helpPri(b)]) || (+new Date(a.created_at) - +new Date(b.created_at)));
  const PRI: Record<string, string> = { high: tx('Urgent', 'ज़रूरी'), medium: tx('Soon', 'जल्द'), low: tx('Can wait', 'सामान्य') };

  async function resolve(id: string) {
    const ok = await run(() => resolveHelp(id, note.trim(), CREWS[0]), tx('Marked done. The citizen can see it.', 'पूरा दर्ज हुआ। नागरिक को दिखेगा।'));
    if (ok) { setOpenId(null); setNote(''); }
  }

  return (
    <>
      <Boxes value={tab} onPick={(k) => { setTab(k); setOpenId(null); }} items={[
        ['open', 'help', tx('To do', 'करना है'), todo.length],
        ['resolved', 'check', tx('Done', 'हो गए'), done.length],
      ]} />
      {!list.length && <p className="empty"><Icon name="check" />{tab === 'open' ? tx('No complaints waiting.', 'कोई शिकायत बाकी नहीं।') : tx('Nothing here yet.', 'अभी कुछ नहीं।')}</p>}
      <div className="cardgrid">
        {list.map((x) => {
          const t = trees.find((tt) => tt.id === x.tree_id);
          const pr = helpPri(x);
          const isDone = x.status === 'resolved';
          return (
            <div className="card" key={x.id}>
              <div className="head">
                <i className={'badge ' + (isDone ? '' : pr)}><Icon name={TYPE_ICON[x.type] || 'help'} /></i>
                <div><h3>{word('h_' + x.type)}</h3><div className="tiny">{ago(daysAgo(x.created_at))}</div></div>
                <span className={'chip ' + (isDone ? 'good' : PRIC[pr])}>{isDone ? word('hs_resolved') : PRI[pr]}</span>
              </div>
              {t && <p className="big">{nm(spById(t.species))} · {t.owner}</p>}
              {t && <p className="muted">{loc(t.loc)} · {t.code}</p>}
              {x.note && <p>“{x.note}”</p>}
              {x.photo && <Photo src={x.photo} className="ph" alt={tx('Photo from citizen', 'नागरिक की फोटो')} />}
              <div className="contact">
                {x.phone && <a className="btn ghost" href={'tel:' + x.phone}><Icon name="phone" />{tx('Call', 'कॉल')}</a>}
                {t && <a className="btn ghost" href={`https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lng}`} target="_blank" rel="noreferrer"><Icon name="pin" />{tx('Map', 'नक्शा')}</a>}
              </div>
              {isDone ? <p className="tiny">{[x.assignee && crew(x.assignee), x.resolved_note].filter(Boolean).join(' · ')}</p> : (
                <>
                  <label className="inline"><Icon name="user" />
                    <select className="sel" aria-label={tx('Team', 'टीम')} value={x.assignee || ''} disabled={busy} onChange={(e) => run(() => assignHelp(x.id, e.target.value || null))}>
                      <option value="">{tx('Choose a team', 'टीम चुनें')}</option>{CREWS.map((c) => <option key={c} value={c}>{crew(c)}</option>)}
                    </select>
                  </label>
                  {openId === x.id ? (
                    <>
                      <textarea className="txa" style={{ marginTop: 10 }} placeholder={tx('What was done?', 'क्या काम किया?')} aria-label={tx('What was done?', 'क्या काम किया?')} value={note} onChange={(e) => setNote(e.target.value)} />
                      <div className="nav2">
                        <button className="btn" disabled={busy} onClick={() => resolve(x.id)}>✓ {tx('Save', 'सहेजें')}</button>
                        <button className="btn ghost" onClick={() => setOpenId(null)}>{tx('Cancel', 'रद्द करें')}</button>
                      </div>
                    </>
                  ) : <div className="nav2"><button className="btn" onClick={() => { setOpenId(x.id); setNote(''); }}>✓ {tx('Work done', 'काम हो गया')}</button></div>}
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
