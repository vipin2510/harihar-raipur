import React, { useState } from 'react';
import { LeafMark, Icon } from '@shared/components/ui';
import { useData, ConfigNeeded, LoadError } from '@shared/store';
import { LangProvider, useLang } from './ctx';
import { Home } from './views/Home';
import { Apply } from './views/Apply';
import { Trees } from './views/Trees';
import { Help } from './views/Help';

export type Tab = 'home' | 'apply' | 'trees' | 'help';

function Shell() {
  const { t, lang, setLang } = useLang();
  const { loading, error, ready, offline, pending, reload } = useData();
  const [tab, setTab] = useState<Tab>('home');
  const [helpTree, setHelpTree] = useState<string | undefined>();

  function goHelp(treeId?: string) { setHelpTree(treeId); setTab('help'); }

  const body = !ready ? <ConfigNeeded />
    : loading ? <div className="center"><p className="muted">{lang === 'hi' ? 'लोड हो रहा है…' : 'Loading…'}</p></div>
    : error && error !== 'config' ? <LoadError message={error} hi={lang === 'hi'} />
    : tab === 'home' ? <Home onTab={setTab} />
    : tab === 'apply' ? <Apply onTab={setTab} />
    : tab === 'trees' ? <Trees onHelp={goHelp} />
    : <Help initialTree={helpTree} onTab={setTab} />;

  const TabBtn = ({ k, icon, label }: { k: Tab; icon: string; label: string }) => (
    <button className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => { setTab(k); if (k !== 'help') setHelpTree(undefined); }}>
      <Icon name={icon} />{t(label)}
    </button>
  );

  return (
    <div className="stage">
      <div className="phone" lang={lang === 'hi' ? 'hi' : 'en'}>
        <div className="phead">
          <div className="pbrand">
            <LeafMark />
            <div><b>{t('appName')}</b><small>Raipur Nagar Nigam · Van Vibhag</small></div>
          </div>
          <button className="langbtn" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
        </div>
        <div className="pbody" key={tab}>
          {(offline || pending > 0) && !loading && (
            <div className="nudge" role="status">
              {offline && <div>{t('offlineB')}</div>}
              {pending > 0 && <><b>{t('pendingN', pending)}</b><button className="btn sm" onClick={() => reload()}>{t('sendNow')}</button></>}
            </div>
          )}
          {body}
        </div>
        <nav className="tabbar">
          <TabBtn k="home" icon="home" label="nav_home" />
          <TabBtn k="apply" icon="plus" label="nav_apply" />
          <TabBtn k="trees" icon="tree" label="nav_trees" />
          <TabBtn k="help" icon="help" label="nav_help" />
        </nav>
      </div>
      <aside className="notes">
        <h2>Hariyar Raipur · हरियर रायपुर</h2>
        <p>Plant a tree near your home. The Raipur Forest Department (Van Vibhag) plans it, plants it in the next January or July window, and helps you look after it.</p>
        <ol>
          <li><b>Apply</b> for trees and pin the exact spot on the map.</li>
          <li>Van Vibhag <b>maps and approves</b> your request and plans the planting.</li>
          <li>Pits are dug and trees <b>planted</b> in the window shown.</li>
          <li>Send <b>growth updates</b> and <b>ask for help</b> whenever a tree needs it.</li>
        </ol>
        <p className="tiny">Data is shared live with the Van Vibhag console. “My applications” and “My trees” are the ones created from this device.</p>
      </aside>
    </div>
  );
}

export function App() {
  return (
    <LangProvider>
      <Shell />
    </LangProvider>
  );
}
