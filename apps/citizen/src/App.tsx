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
  const [menu, setMenu] = useState(false);

  function open(k: Tab) { setTab(k); setHelpTree(undefined); setMenu(false); }
  function showHow() { open('home'); setTimeout(() => document.getElementById('how')?.scrollIntoView({ behavior: 'smooth' }), 50); }
  const item = (icon: string, label: string, onClick: () => void, on = false) => (
    <button className={on ? 'on' : ''} onClick={onClick}><Icon name={icon} />{label}</button>
  );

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
          <button className="hamb" aria-label={t('menu')} aria-expanded={menu} onClick={() => setMenu(true)}><Icon name="menu" /></button>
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
        {menu && (
          <div className="drawer-back" onClick={() => setMenu(false)} onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false); }}>
            <nav className="drawer" aria-label={t('menu')} onClick={(e) => e.stopPropagation()}>
              <div className="drawer-head">
                <LeafMark />
                <b>{t('appName')}</b>
                <button autoFocus aria-label={t('cancel')} onClick={() => setMenu(false)}><Icon name="close" /></button>
              </div>
              {item('home', t('nav_home'), () => open('home'), tab === 'home')}
              {item('plus', t('applyCta'), () => open('apply'), tab === 'apply')}
              {item('tree', t('nav_trees'), () => open('trees'), tab === 'trees')}
              {item('help', t('askHelp'), () => open('help'), tab === 'help')}
              <hr />
              {item('info', t('how'), showHow)}
              {item('globe', t('otherLang'), () => { setLang(lang === 'hi' ? 'en' : 'hi'); setMenu(false); })}
              <a href="/department"><Icon name="lock" />{t('deptLogin')}</a>
            </nav>
          </div>
        )}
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
