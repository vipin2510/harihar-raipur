import React, { useState } from 'react';
import { LeafMark, Icon } from '@shared/components/ui';
import { useData, ConfigNeeded, LoadError } from '@shared/store';
import { supabase } from '@shared/supabase';
import { useStaff } from '@shared/auth';
import { CITIES } from '@shared/reference';
import { LangProvider, useL } from './lang';
import { Accounts } from './views/Accounts';
import { Overview } from './views/Overview';
import { DemandMap } from './views/DemandMap';
import { Requests } from './views/Requests';
import { PlantingPlan } from './views/PlantingPlan';
import { Monitoring } from './views/Monitoring';
import { HelpDesk } from './views/HelpDesk';
import { Catalog } from './views/Catalog';

export type DTab = 'overview' | 'map' | 'req' | 'plan' | 'mon' | 'help' | 'catalog' | 'accounts';

export interface NavSeed { reqStatus?: string; monCond?: string; mapCell?: string; }

// [icon, English, Hindi, English help line, Hindi help line]
const META: Record<DTab, [string, string, string, string, string]> = {
  overview: ['home', 'Home', 'होम', 'Today’s work', 'आज के काम'],
  req: ['list', 'Requests', 'आवेदन', 'Approve or reject', 'स्वीकार या अस्वीकार करें'],
  help: ['help', 'Complaints', 'शिकायतें', 'Send a team', 'टीम भेजें'],
  mon: ['tree', 'Trees', 'पेड़', 'Tap a box to filter', 'देखने के लिए बॉक्स दबाएँ'],
  plan: ['check', 'Planting plan', 'रोपण योजना', 'Do the 3 steps in order', '3 कदम क्रम से करें'],
  map: ['pin', 'Map', 'नक्शा', 'Where trees are wanted', 'पेड़ कहाँ चाहिए'],
  catalog: ['info', 'Tree types', 'पेड़ों की सूची', 'Citizens choose from these', 'नागरिक इनमें से चुनते हैं'],
  accounts: ['lock', 'Staff accounts', 'स्टाफ खाते', 'Who can log in', 'कौन लॉगिन कर सकता है'],
};
const ORDER: DTab[] = ['overview', 'req', 'help', 'mon', 'plan', 'map', 'catalog'];
const BAR: DTab[] = ['overview', 'req', 'help', 'mon']; // the everyday screens, one tap away on a phone

function Console() {
  const { reqs, helps, loading, error, ready } = useData();
  const { tx, hi, lang, setLang, city, setCity } = useL();
  const staff = useStaff();
  const isSuper = staff?.role === 'super_admin';
  const roleName = isSuper ? 'Super Admin' : tx('Officer', 'अधिकारी');
  const name = staff?.full_name || staff?.login_id;
  // the first Super Admin is often just named "Super Admin": don't print it twice
  const who = name === roleName ? roleName : `${name} · ${roleName}`;
  const [tab, setTab] = useState<DTab>('overview');
  const [seed, setSeed] = useState<NavSeed>({});
  const [menu, setMenu] = useState(false);

  function go(t: DTab, s: NavSeed = {}) { setSeed(s); setTab(t); setMenu(false); window.scrollTo(0, 0); }

  const count: Partial<Record<DTab, number>> = {
    req: reqs.filter((r) => r.status === 'received').length,
    help: helps.filter((h) => h.status !== 'resolved').length,
  };
  const title = (k: DTab) => (hi ? META[k][2] : META[k][1]);
  const tabs = isSuper ? [...ORDER, 'accounts' as DTab] : ORDER;
  const signOut = () => supabase.auth.signOut();

  const body = !ready ? <ConfigNeeded />
    : loading ? <p className="muted">{tx('Loading…', 'लोड हो रहा है…')}</p>
    : error && error !== 'config' ? <LoadError message={error} hi={hi} />
    : tab === 'overview' ? <Overview go={go} />
    : tab === 'map' ? <DemandMap seed={seed} />
    : tab === 'req' ? <Requests seed={seed} />
    : tab === 'plan' ? <PlantingPlan />
    : tab === 'mon' ? <Monitoring seed={seed} />
    : tab === 'help' ? <HelpDesk />
    : tab === 'accounts' && isSuper ? <Accounts />
    : <Catalog />;

  const navButton = (k: DTab) => (
    <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
      <Icon name={META[k][0]} /><span>{title(k)}</span>{count[k] ? <span className="ct">{count[k]}</span> : null}
    </button>
  );

  return (
    <>
      <div className="top ctop">
        <div className="brand">
          <button className="hamb" aria-label={tx('Menu', 'मेनू')} aria-expanded={menu} onClick={() => setMenu(true)}><Icon name="menu" /></button>
          <LeafMark />
          <span className="bname">{tx('Harihar Raipur', 'हरिहर रायपुर')}</span>
          <label className="citysel"><Icon name="pin" />
            <select aria-label={tx('City', 'शहर')} value={city.id} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => <option key={c.id} value={c.id}>{hi ? c.hi : c.en}</option>)}
            </select>
          </label>
          <button className="langbtn" onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>{lang === 'hi' ? 'EN' : 'हिन्दी'}</button>
        </div>
        <div className="btns who">
          {staff && <span className="tiny">{who}</span>}
          <button className="btn sm ghost" onClick={signOut}>{tx('Sign out', 'लॉग आउट')}</button>
        </div>
      </div>
      <div className="console">
        {menu && <div className="side-back" onClick={() => setMenu(false)} />}
        <nav className={'side' + (menu ? ' open' : '')} aria-label={tx('Console sections', 'सभी भाग')}>
          {tabs.map(navButton)}
          <div className="side-foot">
            {staff && <span className="tiny">{who}</span>}
            <button onClick={signOut}><Icon name="lock" /><span>{tx('Sign out', 'लॉग आउट')}</span></button>
          </div>
        </nav>
        <section className="dmain">
          <div className="dh"><div><h1>{title(tab)}</h1><p>{hi ? META[tab][4] : META[tab][3]}</p></div></div>
          {body}
        </section>
      </div>
      <nav className="dbar">
        {BAR.map(navButton)}
        <button onClick={() => setMenu(true)}><Icon name="menu" /><span>{tx('More', 'और')}</span></button>
      </nav>
    </>
  );
}

export function App() {
  return (
    <LangProvider>
      <Console />
    </LangProvider>
  );
}
