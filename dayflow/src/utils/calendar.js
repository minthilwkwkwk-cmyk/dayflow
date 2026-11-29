import { addDays, dateRange, monthEnd, monthOf, monthStart, startOfWeek } from './date.js';
import { instanceKey, planInstances } from './instancePlanner.js';
import { summarize } from './stats.js';

/** Rentang tanggal yang ditampilkan grid (termasuk hari bulan lain di awal/akhir). */
export function gridRange(ym, weekStart = 1) {
  return { from: startOfWeek(monthStart(ym), weekStart), to: addDays(startOfWeek(monthEnd(ym), weekStart), 6) };
}

/** Array minggu; tiap minggu 7 sel { date, inMonth }. */
export function calendarGrid(ym, weekStart = 1) {
  const { from, to } = gridRange(ym, weekStart);
  const cells = dateRange(from, to).map((date) => ({ date, inMonth: monthOf(date) === ym }));
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/**
 * Menambahkan jadwal PROYEKSI dari template untuk tanggal setelah hari ini, agar bulan-bulan ke depan
 * tetap menunjukkan aktivitas walau instance belum dibuat (horizon). Masa lalu/hari ini tidak pernah
 * diproyeksikan: hanya instance nyata yang dihitung. Item proyeksi bertanda projected:true, id null.
 */
export function projectFuture({ instances, tasks, categories, from, to, today }) {
  const start = from > today ? from : addDays(today, 1);
  if (start > to) return instances;
  const existingKeys = new Set(instances.map((i) => instanceKey(i.taskId, i.date)));
  const projected = planInstances({ tasks, categories, from: start, to, existingKeys, makeId: () => null })
    .map((i) => ({ ...i, projected: true }));
  return [...instances, ...projected];
}

export function summarizeByDate(instances) {
  const groups = new Map();
  for (const i of instances) (groups.get(i.date) ?? groups.set(i.date, []).get(i.date)).push(i);
  return new Map([...groups].map(([date, list]) => [date, summarize(list)]));
}

/**
 * none: tanpa tugas (tidak ada indikator, bukan 0%) | upcoming: tanggal mendatang
 * complete | partial | missed (lewat, tidak ada yang selesai) | pending (hari ini, belum ada yang selesai)
 */
export function dayStatus(summary, date, today) {
  if (!summary || summary.total === 0) return 'none';
  if (date > today) return 'upcoming';
  if (summary.completed === summary.total) return 'complete';
  if (summary.completed > 0) return 'partial';
  return date === today ? 'pending' : 'missed';
}
