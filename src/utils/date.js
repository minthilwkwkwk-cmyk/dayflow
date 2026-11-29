// Semua tanggal berupa string lokal 'YYYY-MM-DD'. Tidak pernah memakai toISOString()
// (yang mengonversi ke UTC dan menggeser tanggal di zona waktu seperti WIB).

const pad = (n) => String(n).padStart(2, '0');

export function toDateStr(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isValidDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseDateStr(s) {
  if (!isValidDateStr(s)) throw new RangeError(`Tanggal tidak valid: ${s}`);
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d); // konstruktor lokal, jam 00:00 lokal
}

export function addDays(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d + n)); // Date menormalkan limpahan hari/bulan
}

/** Selisih hari kalender (b - a). Aman terhadap DST karena memakai UTC murni dari komponen. */
export function diffDays(a, b) {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

/** 0 = Minggu ... 6 = Sabtu */
export function weekdayOf(s) {
  return parseDateStr(s).getDay();
}

/** Daftar tanggal inklusif dari start sampai end. Kosong jika start > end. */
export function dateRange(start, end) {
  const out = [];
  for (let d = start; diffDays(d, end) >= 0; d = addDays(d, 1)) out.push(d);
  return out;
}

export function startOfWeek(s, weekStart = 1) {
  const back = (weekdayOf(s) - weekStart + 7) % 7;
  return addDays(s, -back);
}

// ---- Bulan: string 'YYYY-MM' ----
export const monthOf = (s) => s.slice(0, 7);
export const monthStart = (ym) => `${ym}-01`;

export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** Tanggal terakhir bulan itu (hari ke-0 bulan berikutnya = akhir bulan ini). */
export function monthEnd(ym) {
  const [y, m] = ym.split('-').map(Number);
  return toDateStr(new Date(y, m, 0));
}
