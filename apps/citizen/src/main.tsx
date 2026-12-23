import React from 'react';
import ReactDOM from 'react-dom/client';
import '@shared/styles.css';
import { DataProvider, ToastProvider } from '@shared/store';
import { App } from './App';
import { AuthGate } from '@shared/auth';
import { registerServiceWorker } from '@shared/offline';

registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthGate role="citizen">
    <DataProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </DataProvider>
    </AuthGate>
  </React.StrictMode>,
);
