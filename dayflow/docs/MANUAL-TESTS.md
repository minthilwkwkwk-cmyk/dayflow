# Uji manual DayFlow (yang tidak bisa diotomatisasi dengan node)

Jalankan di komputer Anda: `npm install && npm test && npm run build && npm run preview`
lalu buka alamat yang tampil (jangan `npm run dev`: service worker nonaktif di mode dev).

## A. Offline (butuh browser; spesifikasi poin 12)
1. Buka aplikasi sekali saat online, tunggu banner "DayFlow siap dipakai offline".
2. DevTools > Application > Service Workers: status *activated and running*. Cache Storage berisi aset `workbox-precache`.
3. Centang "Offline" (Network) atau matikan jaringan, muat ulang halaman.
   - Harapan: aplikasi tampil utuh (font Inter, ikon, grafik), semua halaman bisa dibuka.
4. Saat offline: tambah tugas, centang, edit, ekspor backup. Muat ulang: data tetap ada.
5. Online lagi, ubah sesuatu di kode, `npm run build`, muat ulang `preview`:
   banner "Versi baru tersedia" > Perbarui > data tetap ada.

## B. Install PWA
- Chrome/Edge desktop: ikon Install di address bar. Android Chrome: menu > Instal aplikasi.
- iPhone/iPad (Safari): Bagikan > Tambah ke Layar Utama. Buka dari ikon: tanpa bar Safari.
- Lighthouse > PWA/Installable: tidak ada galat manifest. Ikon maskable tampil rapi (tidak terpotong).

## C. Responsif & mobile (spesifikasi poin 13)
Cek di DevTools device mode (iPhone SE 375px, iPhone 14 Pro 393px, Pixel 7, iPad, desktop 1280px) dan, bila bisa, HP asli:
- [ ] Mobile: navigasi bawah, tidak ada scroll horizontal di halaman mana pun.
- [ ] Desktop (>= 768px): sidebar tampil, navigasi bawah hilang.
- [ ] Tombol Tambah tidak menutupi navigasi bawah (cek di iPhone dengan home indicator) dan item terakhir daftar bisa di-scroll sampai terlihat penuh.
- [ ] Memfokus input (judul tugas, pencarian, tanggal) TIDAK memperbesar layar di Safari iOS.
- [ ] Form tambah tugas: sheet dari bawah bisa di-scroll saat keyboard terbuka; tombol Simpan terjangkau.
- [ ] Kalender: sel tanggal cukup besar untuk disentuh; persen terbaca di 375px.
- [ ] Target sentuh utama >= 44px (checkbox, tombol navigasi, FAB).
- [ ] Grafik: ukuran menyesuaikan lebar layar; saat dimuat muncul kerangka lalu grafik, tanpa layout bergeser.
- [ ] Tema gelap dan terang: kontras teks cukup, warna status bar mengikuti tema.

## D. Penyimpanan
- Muat ulang berkali-kali: data tetap ada. Setelah `Reset data aplikasi`: kategori default kembali, lainnya kosong.
- Backup > ubah data > impor backup: data kembali. Impor file JSON rusak: ditolak, data tidak berubah.
