import React from 'react';
import ReactDOM from 'react-dom/client';
import '@shared/styles.css';
import { DataProvider, ToastProvider } from '@shared/store';
import { App } from './App';
import { AuthGate } from '@shared/auth';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthGate role="officer">
    <DataProvider includeInactiveSpecies>
      <ToastProvider>
        <App />
      </ToastProvider>
    </DataProvider>
    </AuthGate>
  </React.StrictMode>,
);
