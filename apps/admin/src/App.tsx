import React, { useState } from 'react';
import { LeafMark } from '@shared/components/ui';
import { useData, ConfigNeeded, LoadError } from '@shared/store';
import { supabase } from '@shared/supabase';
import { useStaff } from '@shared/auth';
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

const META: Record<DTab, [string, string]> = {
  overview: ['Overview', 'What needs a decision this week, across requests, planting and care.'],
  map: ['Demand map', 'Requests grouped by grid cell, so planting can be planned where demand is.'],
  req: ['Requests', 'Applications from citizens. Approve, reject or move to the other planting window.'],
  plan: ['Planting plan', 'Materials, pits, labour and dates for each January or July batch.'],
  mon: ['Monitoring', 'Every planted tree, from citizen updates. Find silent and struggling trees early.'],
  help: ['Help desk', 'Requests from citizens for water, manure, guards and protection.'],
  accounts: ['Accounts', 'Who can sign in to the department panel.'],
  catalog: ['Species catalog', 'The trees citizens can choose and their indicative rates and spacing.'],
};

export function App() {
  const { reqs, helps, loading, error, ready } = useData();
  const staff = useStaff();
  const isSuper = staff?.role === 'super_admin';
  const [tab, setTab] = useState<DTab>('overview');
  const [seed, setSeed] = useState<NavSeed>({});

  function go(t: DTab, s: NavSeed = {}) { setSeed(s); setTab(t); }

  const recv = reqs.filter((r) => r.status === 'received').length;
  const openH = helps.filter((h) => h.status !== 'resolved').length;

  const tabs: [DTab, string, number?][] = [
    ['overview', 'Overview'], ['map', 'Demand map'], ['req', 'Requests', recv],
    ['plan', 'Planting plan'], ['mon', 'Monitoring'], ['help', 'Help desk', openH], ['catalog', 'Catalog'],
  ];
  if (isSuper) tabs.push(['accounts', 'Accounts']);

  const body = !ready ? <ConfigNeeded />
    : loading ? <p className="muted">Loading…</p>
    : error && error !== 'config' ? <LoadError message={error} />
    : tab === 'overview' ? <Overview go={go} />
    : tab === 'map' ? <DemandMap seed={seed} />
    : tab === 'req' ? <Requests seed={seed} />
    : tab === 'plan' ? <PlantingPlan />
    : tab === 'mon' ? <Monitoring seed={seed} />
    : tab === 'help' ? <HelpDesk />
    : tab === 'accounts' && isSuper ? <Accounts />
    : <Catalog />;

  return (
    <>
      <div className="top">
        <div className="brand">
          <LeafMark />
          <span className="bname">Hariyar Raipur</span><span className="bhi">हरियर रायपुर · एक पेड़ माँ के नाम</span>
        </div>
        <div className="btns">
          <span className="chip leaf">Van Vibhag console</span>
          {staff && <span className="tiny">{staff.full_name || staff.login_id} · {isSuper ? 'Super Admin' : 'Officer'}</span>}
          <button className="btn sm ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </div>
      <div className="console">
        <nav className="side" aria-label="Console sections">
          {tabs.map(([k, label, ct]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
              {label}{ct ? <span className="ct">{ct}</span> : null}
            </button>
          ))}
        </nav>
        <section className="dmain">
          <div className="dh"><div><h1>{META[tab][0]}</h1><p>{META[tab][1]}</p></div></div>
          {body}
        </section>
      </div>
    </>
  );
}
