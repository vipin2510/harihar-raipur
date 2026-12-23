import React from 'react';
import { DataProvider, ToastProvider } from '@shared/store';
import { AuthGate } from '@shared/auth';
import { App as CitizenApp } from '../../citizen/src/App';
import { App as AdminApp } from '../../admin/src/App';

// One deployment, two addresses: "/" is the citizen app, "/department" is the
// Van Vibhag console (login required). Moving between them loads a fresh page.
function isDepartment(): boolean {
  if (location.hash === '#admin') history.replaceState(null, '', '/department'); // old links
  return /^\/department(\/|$)/.test(location.pathname);
}

export function Root() {
  return isDepartment() ? (
    <AuthGate role="officer">
      <DataProvider includeInactiveSpecies>
        <ToastProvider>
          <AdminApp />
        </ToastProvider>
      </DataProvider>
    </AuthGate>
  ) : (
    <AuthGate role="citizen">
      <DataProvider>
        <ToastProvider>
          <CitizenApp />
          <p className="deptlink"><a href="/department">Department login</a></p>
        </ToastProvider>
      </DataProvider>
    </AuthGate>
  );
}
