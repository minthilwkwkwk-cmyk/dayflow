import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { manifest, workbox } from './pwa.config.js';

// Base URL: '/' secara default. Untuk GitHub Pages set VITE_BASE=/nama-repo/ saat build
// (workflow deploy.yml sudah melakukannya). Base absolut dibutuhkan agar scope service worker benar.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [
    react(),
    VitePWA({
      // 'prompt': pembaruan tidak memuat ulang halaman diam-diam; pengguna memilih lewat banner.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'icons/apple-touch-icon.png'],
      manifest,
      workbox,
      devOptions: { enabled: false },
    }),
  ],
});
