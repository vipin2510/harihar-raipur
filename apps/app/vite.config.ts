import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  // Shared static assets (logo, /dp2031 zoning sheets) served from the shared folder.
  publicDir: fileURLToPath(new URL('../../shared/public', import.meta.url)),
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('../../shared', import.meta.url)),
    },
  },
});
