import { addDays, dateRange, weekdayOf } from './date.js';
import { WEEKDAY_LABELS } from './constants.js';

/** Persentase selesai, atau null bila tidak ada tugas (bukan 0%). */
/** Tugas yang dilewati (skipped) bukan "gagal": dikeluarkan dari semua perhitungan. */
const counted = (list) => list.filter((i) => !i.skipped);

export const completionRate = (list) => {
  const c = counted(list);
  return c.length === 0 ? null : Math.round((c.filter((i) => i.completed).length / c.length) * 100);
};

export function summarize(list) {
  const c = counted(list);
  const completed = c.filter((i) => i.completed).length;
  return { total: c.length, completed, pending: c.length - completed, rate: completionRate(c) };
}

/**
 * 7 hari mulai weekStartDate. rate = null untuk hari tanpa tugas DAN untuk hari yang belum terjadi
 * (today diberikan): tugas terjadwal di masa depan belum "gagal", jadi bukan 0%.
 */
export function weeklySeries(instances, weekStartDate, today = null) {
  return Array.from({ length: 7 }, (_, n) => {
    const date = addDays(weekStartDate, n);
    const s = summarize(instances.filter((i) => i.date === date));
    const upcoming = today !== null && date > today;
    return { date, label: WEEKDAY_LABELS[weekdayOf(date)], ...s, rate: upcoming ? null : s.rate, upcoming };
  });
}

/** Hanya instance sampai hari ini: dasar semua perhitungan completion rate. */
export const upTo = (instances, today) => instances.filter((i) => i.date <= today);
export const between = (instances, from, to) => instances.filter((i) => i.date >= from && i.date <= to);

export function categoryPerformance(instances) {
  const groups = new Map();
  for (const i of instances) {
    const g = groups.get(i.categoryId) ?? { categoryId: i.categoryId, name: i.categoryName, items: [] };
    g.items.push(i);
    groups.set(i.categoryId, g);
  }
  return [...groups.values()]
    .map(({ items, ...g }) => ({ ...g, ...summarize(items) }))
    .filter((c) => c.total > 0) // kategori yang seluruh tugasnya dilewati tidak ditampilkan
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'id'));
}

/**
 * Streak satu rutinitas: hitung mundur dari hari terjadwal terakhir sampai hari ini.
 * Hanya hari yang punya instance (= hari terjadwal) yang dihitung, jadi hari libur tidak memutus.
 * Instance hari ini yang belum selesai belum memutus streak (harinya belum berakhir).
 */
export function currentStreak(taskInstances, today) {
  // Hari yang dilewati diperlakukan seperti hari tanpa jadwal: tidak memutus dan tidak menambah streak.
  const past = taskInstances.filter((i) => i.date <= today && !i.skipped).sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  for (const i of past) {
    if (i.completed) streak++;
    else if (i.date === today) continue;
    else break;
  }
  return streak;
}

/** Streak terpanjang yang sedang berjalan di antara rutinitas (taskIds). null bila semua 0. */
export function bestCurrentStreak(instances, today, taskIds) {
  const byTask = new Map();
  for (const i of instances) {
    if (!taskIds.has(i.taskId)) continue;
    (byTask.get(i.taskId) ?? byTask.set(i.taskId, []).get(i.taskId)).push(i);
  }
  let best = null;
  for (const [taskId, list] of byTask) {
    const streak = currentStreak(list, today);
    if (streak > 0 && (!best || streak > best.streak)) {
      const latest = [...list].sort((a, b) => b.date.localeCompare(a.date))[0];
      best = { taskId, title: latest.title, streak };
    }
  }
  return best;
}

/** Streak terpanjang sepanjang riwayat; hari ini yang belum selesai diabaikan (belum memutus). */
export function longestStreak(taskInstances, today) {
  const sorted = taskInstances.filter((i) => i.date <= today && !i.skipped).sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  for (const i of sorted) {
    if (i.completed) best = Math.max(best, ++run);
    else if (i.date !== today) run = 0;
  }
  return best;
}

/** Streak per rutinitas (template RECURRING yang masih ada). */
export function streaksByTask(instances, today, tasks) {
  const byTask = new Map();
  for (const i of instances) (byTask.get(i.taskId) ?? byTask.set(i.taskId, []).get(i.taskId)).push(i);
  return tasks
    .filter((t) => t.type === 'RECURRING')
    .map((t) => {
      const list = byTask.get(t.id) ?? [];
      const past = list.filter((i) => i.date <= today && !i.skipped);
      return {
        taskId: t.id, title: t.title, current: currentStreak(list, today), longest: longestStreak(list, today),
        scheduled: past.length, completed: past.filter((i) => i.completed).length,
      };
    })
    .sort((a, b) => b.current - a.current || b.longest - a.longest || a.title.localeCompare(b.title, 'id'));
}

/** Satu entri per tanggal dari..sampai; rate null bila tidak ada tugas. */
export function dailySeries(instances, from, to) {
  const byDate = new Map();
  for (const i of instances) (byDate.get(i.date) ?? byDate.set(i.date, []).get(i.date)).push(i);
  return dateRange(from, to).map((date) => ({ date, ...summarize(byDate.get(date) ?? []) }));
}

/** Riwayat: hanya tanggal yang punya tugas, terbaru dulu. */
export const completionHistory = (instances, from, to) =>
  dailySeries(instances, from, to).filter((d) => d.total > 0).reverse();

/**
 * Hari dengan completion rate tertinggi pada weeklySeries. Mengabaikan hari tanpa tugas dan hari yang
 * belum terjadi (rate null) serta hari tanpa satu pun tugas selesai (0% bukan "terbaik"). Seri: yang paling awal.
 */
export function bestDayOf(series) {
  let best = null;
  for (const d of series) if (d.rate !== null && d.rate > 0 && (!best || d.rate > best.rate)) best = d;
  return best;
}
