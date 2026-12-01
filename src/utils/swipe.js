// Matematika gestur "geser ke kiri untuk menampilkan tombol hapus" (tanpa DOM agar bisa diuji).

export const SWIPE_WIDTH = 80;   // lebar panel tombol hapus (px)
export const SWIPE_SLOP = 8;     // gerakan minimal sebelum arah dianggap jelas (px)

/** Posisi baris (px, 0 s/d -width) saat digeser dx dari keadaan awal tertutup/terbuka. */
export function swipeOffset(startOpen, dx, width = SWIPE_WIDTH) {
  const raw = (startOpen ? -width : 0) + dx;
  return Math.min(0, Math.max(-width, raw));
}

/** Setelah dilepas: terbuka bila sudah melewati separuh lebar. */
export const swipeSettles = (offset, width = SWIPE_WIDTH) => offset < -width / 2;

export const isHorizontalIntent = (dx, dy, slop = SWIPE_SLOP) => Math.abs(dx) > slop && Math.abs(dx) > Math.abs(dy);
/** Gerakan vertikal = pengguna menggulir daftar; gestur geser harus mengalah. */
export const isVerticalIntent = (dx, dy, slop = SWIPE_SLOP) => Math.abs(dy) > slop && Math.abs(dy) >= Math.abs(dx);
