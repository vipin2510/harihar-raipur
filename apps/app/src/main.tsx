import React from 'react';
import ReactDOM from 'react-dom/client';
import '@shared/styles.css';
import { Root } from './Root';
import { registerServiceWorker } from '@shared/offline';

registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
