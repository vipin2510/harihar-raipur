import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  // Serve shared static assets (e.g. /dp2031 zoning sheets) from the shared folder
  // so both apps ship the same files without duplicating them.
  publicDir: fileURLToPath(new URL('../../shared/public', import.meta.url)),
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('../../shared', import.meta.url)),
    },
  },
});
