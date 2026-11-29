import { CATEGORY_ICON_NAMES } from './constants.js';

const COLOR_RE = /^#[0-9a-f]{6}$/i;

/** categories = daftar kategori yang sudah ada; selfId = kategori yang sedang diedit (dikecualikan dari cek nama). */
export function validateCategoryInput(input, categories, selfId = null) {
  const errors = {};
  const name = (input.name ?? '').trim();
  if (!name) errors.name = 'Nama kategori wajib diisi.';
  else if (name.length > 30) errors.name = 'Nama maksimal 30 karakter.';
  else if (categories.some((c) => c.id !== selfId && c.name.trim().toLowerCase() === name.toLowerCase())) {
    errors.name = 'Nama kategori sudah dipakai.';
  }
  if (!COLOR_RE.test(input.color ?? '')) errors.color = 'Pilih warna.';
  if (!CATEGORY_ICON_NAMES.includes(input.icon)) errors.icon = 'Pilih ikon.';
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Aturan hapus: kategori harus ada, dan minimal satu kategori tersisa.
 * usedBy > 0 berarti ada template yang memakainya: harus dipindahkan ke kategori pengganti dulu.
 * (Riwayat instance aman: menyimpan snapshot nama kategori.)
 */
export function canDeleteCategory(categories, tasks, id) {
  if (!categories.some((c) => c.id === id)) return { ok: false, reason: 'Kategori tidak ditemukan.', usedBy: 0 };
  if (categories.length <= 1) return { ok: false, reason: 'Minimal harus ada satu kategori.', usedBy: 0 };
  return { ok: true, usedBy: tasks.filter((t) => t.categoryId === id).length };
}

/** Urutan tampilan: waktu dibuat, lalu nama. (IndexedDB mengurutkan menurut UUID, yaitu acak.) */
export const sortCategories = (list) =>
  [...list].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.name.localeCompare(b.name, 'id'));
