import { PRIORITIES } from './constants.js';

const pad = (n) => String(n).padStart(2, '0');

/** 'YYYY-MM-DD HH:mm' dalam waktu lokal. */
export function formatLocalDateTime(ms) {
  if (typeof ms !== 'number') return '';
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * RFC 4180: kutip bila ada koma/kutip/baris baru. Sel teks yang diawali = + - @ diberi awalan ' agar
 * tidak dieksekusi sebagai rumus saat dibuka di Excel/Sheets (CSV injection).
 */
export function escapeCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows, columns) {
  const lines = [columns.map((c) => escapeCell(c.header)).join(',')];
  for (const row of rows) lines.push(columns.map((c) => escapeCell(c.value(row))).join(','));
  return lines.join('\r\n');
}

const COLUMNS = [
  { header: 'Tanggal', value: (i) => i.date },
  { header: 'Judul', value: (i) => i.title },
  { header: 'Kategori', value: (i) => i.categoryName },
  { header: 'Prioritas', value: (i) => PRIORITIES[i.priority]?.label ?? i.priority },
  { header: 'Jam', value: (i) => i.scheduledTime ?? '' },
  { header: 'Status', value: (i) => (i.skipped ? 'Dilewati' : i.completed ? 'Selesai' : 'Belum selesai') },
  { header: 'Waktu selesai', value: (i) => formatLocalDateTime(i.completedAt) },
  { header: 'ID tugas', value: (i) => i.taskId },
];

/** Riwayat checklist (snapshot) urut tanggal lalu judul. */
export function instancesToCsv(instances) {
  const sorted = [...instances].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title, 'id'));
  return toCsv(sorted, COLUMNS);
}
