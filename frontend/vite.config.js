// Configuration du serveur de développement Vite.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()], // active JSX + Fast Refresh (rechargement instantané)
  server: {
    port: 5175, // port demandé pour ce projet
    open: false, // on n'ouvre pas le navigateur automatiquement
  },
});
