import React, { useState } from 'react';
import { DataProvider, ToastProvider } from '@shared/store';
import { App as CitizenApp } from '../../citizen/src/App';
import { App as AdminApp } from '../../admin/src/App';

// Single-link shell: one deployment that serves both the citizen app and the
// Van Vibhag console, switched by a toggle in the top bar. Each role mounts its
// own data/toast providers (admin needs inactive species too), and remounting
// on switch (key={role}) gives each a clean, freshly-loaded tree.
type Role = 'citizen' | 'admin';
const KEY = 'hr_role';

function initialRole(): Role {
  const h = location.hash.replace('#', '');
  if (h === 'admin' || h === 'citizen') return h;
  return localStorage.getItem(KEY) === 'admin' ? 'admin' : 'citizen';
}

export function Root() {
  const [role, setRole] = useState<Role>(initialRole);

  function pick(r: Role) {
    setRole(r);
    try { localStorage.setItem(KEY, r); } catch { /* ignore */ }
    history.replaceState(null, '', '#' + r);
  }

  return (
    <>
      <div className="rolebar">
        <div className="rolebrand">
          <img src="/harihar-logo.webp" alt="" width={26} height={26} />
          <b>Hariyar Raipur</b>
        </div>
        <div className="roletoggle" role="tablist" aria-label="Choose view">
          <button role="tab" aria-selected={role === 'citizen'} className={role === 'citizen' ? 'on' : ''} onClick={() => pick('citizen')}>
            Citizen
          </button>
          <button role="tab" aria-selected={role === 'admin'} className={role === 'admin' ? 'on' : ''} onClick={() => pick('admin')}>
            Van Vibhag
          </button>
        </div>
      </div>
      <div className="roleview" key={role}>
        {role === 'citizen' ? (
          <DataProvider>
            <ToastProvider>
              <CitizenApp />
            </ToastProvider>
          </DataProvider>
        ) : (
          <DataProvider includeInactiveSpecies>
            <ToastProvider>
              <AdminApp />
            </ToastProvider>
          </DataProvider>
        )}
      </div>
    </>
  );
}
