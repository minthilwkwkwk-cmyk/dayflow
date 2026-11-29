// Konfigurasi PWA. Dipisah dari vite.config.js agar isinya bisa diuji tanpa Vite (lihat tests/pwa.test.js).
// URL di manifest sengaja relatif: dihitung terhadap lokasi manifest, sehingga benar di root maupun /nama-repo/.

export const manifest = {
  id: '.',
  name: 'DayFlow',
  short_name: 'DayFlow',
  description: 'Pelacak rutinitas, tugas, dan kebiasaan harian yang bekerja offline.',
  lang: 'id',
  dir: 'ltr',
  start_url: '.',
  scope: '.',
  display: 'standalone',
  background_color: '#0f172a',
  theme_color: '#0f172a',
  categories: ['productivity', 'lifestyle'],
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
  shortcuts: [{ name: 'Tugas hari ini', short_name: 'Tugas', url: './#/tasks' }],
};

// Semua aset hasil build (termasuk font Inter yang di-bundle & chunk grafik) di-precache,
// sehingga aplikasi tetap utuh setelah pemuatan pertama berhasil.
export const workbox = {
  globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2}'],
  navigateFallback: 'index.html',
  cleanupOutdatedCaches: true,
  maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
};
