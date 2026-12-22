import React from 'react';
import ReactDOM from 'react-dom/client';
import '@shared/styles.css';
import { DataProvider, ToastProvider } from '@shared/store';
import { App } from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DataProvider includeInactiveSpecies>
      <ToastProvider>
        <App />
      </ToastProvider>
    </DataProvider>
  </React.StrictMode>,
);
