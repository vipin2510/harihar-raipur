import React, { useEffect, useState } from 'react';
import { DataProvider, ToastProvider } from '@shared/store';
import { AuthGate } from '@shared/auth';
import { App as CitizenApp } from '../../citizen/src/App';
import { App as AdminApp } from '../../admin/src/App';

// Single-link shell: one deployment that serves both the citizen app and the
// Van Vibhag console, switched by a toggle in the top bar. Each role mounts its
// own data/toast providers (admin needs inactive species too), and remounting
// on switch (key={role}) gives each a clean, freshly-loaded tree.
// For the console there is also a Desktop ⇄ Mobile toggle that renders it inside
// a forced phone frame, so the mobile layout can be shown on a laptop in demos.
type Role = 'citizen' | 'admin';
type Device = 'desktop' | 'mobile';
const ROLE_KEY = 'hr_role';
const DEV_KEY = 'hr_device';

function initialRole(): Role {
  const h = location.hash.replace('#', '');
  if (h === 'admin' || h === 'citizen') return h;
  return localStorage.getItem(ROLE_KEY) === 'admin' ? 'admin' : 'citizen';
}

export function Root() {
  const [role, setRole] = useState<Role>(initialRole);
  const [device, setDevice] = useState<Device>(() => (localStorage.getItem(DEV_KEY) === 'mobile' ? 'mobile' : 'desktop'));

  // Follow #citizen / #admin links opened while the app is already loaded.
  useEffect(() => {
    const onHash = () => {
      const h = location.hash.replace('#', '');
      if (h === 'admin' || h === 'citizen') setRole(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function pick(r: Role) {
    setRole(r);
    try { localStorage.setItem(ROLE_KEY, r); } catch { /* ignore */ }
    history.replaceState(null, '', '#' + r);
  }
  function pickDevice(d: Device) {
    setDevice(d);
    try { localStorage.setItem(DEV_KEY, d); } catch { /* ignore */ }
  }

  const forceMobile = role === 'admin' && device === 'mobile';

  return (
    <>
      <div className="rolebar">
        <div className="rolebrand">
          <img src="/harihar-logo.webp" alt="" width={26} height={26} />
          <b>Hariyar Raipur</b>
        </div>
        <div className="rolebar-tools">
          {role === 'admin' && (
            <div className="roletoggle devtoggle" role="group" aria-label="View size">
              <button aria-pressed={device === 'desktop'} className={device === 'desktop' ? 'on' : ''} onClick={() => pickDevice('desktop')}>Desktop</button>
              <button aria-pressed={device === 'mobile'} className={device === 'mobile' ? 'on' : ''} onClick={() => pickDevice('mobile')}>Mobile</button>
            </div>
          )}
          <div className="roletoggle" role="tablist" aria-label="Choose view">
            <button role="tab" aria-selected={role === 'citizen'} className={role === 'citizen' ? 'on' : ''} onClick={() => pick('citizen')}>Citizen</button>
            <button role="tab" aria-selected={role === 'admin'} className={role === 'admin' ? 'on' : ''} onClick={() => pick('admin')}>Van Vibhag</button>
          </div>
        </div>
      </div>
      <div className={'roleview' + (forceMobile ? ' dev-mobile' : '')} key={role}>
        {role === 'citizen' ? (
          <AuthGate role="citizen">
            <DataProvider>
              <ToastProvider>
                <CitizenApp />
              </ToastProvider>
            </DataProvider>
          </AuthGate>
        ) : (
          <AuthGate role="officer">
            <DataProvider includeInactiveSpecies>
              <ToastProvider>
                <AdminApp />
              </ToastProvider>
            </DataProvider>
          </AuthGate>
        )}
      </div>
    </>
  );
}
