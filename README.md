# DayFlow

## Menjalankan
```bash
npm install
npm run dev        # http://localhost:5173
```
Produksi lokal: `npm run build && npm run preview`.

## Penting
Source (`src/*.jsx`) **harus** diproses Vite. Jangan menyajikan folder proyek dengan
Live Server, `python -m http.server`, atau membuka `index.html` langsung: browser akan
menolak `main.jsx` dengan error MIME type `text/jsx` dan halaman kosong.

## Deploy GitHub Pages
Settings > Pages > Source: **GitHub Actions**. Push ke `main`; workflow `deploy.yml`
membangun lalu mengunggah folder `dist` (bukan folder sumber).

## Tes
```bash
npm test
```
Menjalankan tes logika (tanggal, recurrence, statistik, validasi) dan tes integrasi service
terhadap Dexie memakai `fake-indexeddb` (tidak butuh browser).

## Backup & data
Pengaturan > Data: ekspor/impor backup JSON (memuat `schemaVersion`, divalidasi penuh sebelum
data lama disentuh, dan dikonfirmasi sebelum mengganti), ekspor riwayat CSV (UTF-8 dengan BOM untuk
Excel), dan reset data. Saat skema naik, tambahkan migrasi di `MIGRATIONS` (`src/utils/backup.js`).

## PWA & offline
Build produksi (`npm run build`) menghasilkan service worker (vite-plugin-pwa) yang meng-precache seluruh
aset. Service worker NONAKTIF di `npm run dev`; uji offline dengan `npm run build && npm run preview`.
Pembaruan tidak otomatis memuat ulang halaman: pengguna memilih lewat banner. Ikon dibuat dari
`scripts/generate-icons.mjs`. Daftar uji manual (offline, install, responsif): `docs/MANUAL-TESTS.md`.

Base URL default `/`. Untuk GitHub Pages: `VITE_BASE=/nama-repo/ npm run build` (otomatis di workflow).
