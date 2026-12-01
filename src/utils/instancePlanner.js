import { dateRange } from './date.js';
import { isScheduledOn } from './recurrence.js';

export const instanceKey = (taskId, date) => `${taskId}|${date}`;

/**
 * Menentukan instance baru yang perlu dibuat. Fungsi murni & idempotent:
 * pasangan (taskId, date) yang sudah ada di existingKeys tidak pernah dibuat lagi,
 * sehingga memanggilnya berulang dengan hasil yang disimpan menghasilkan daftar kosong.
 *
 * @param {object} p
 * @param {object[]} p.tasks        template task
 * @param {Map|object} p.categories id -> {name}
 * @param {string} p.from           tanggal awal (inklusif)
 * @param {string} p.to             tanggal akhir (inklusif)
 * @param {Set<string>} p.existingKeys kumpulan instanceKey yang sudah tersimpan
 * @param {() => string} p.makeId   pembuat UUID (diinjeksi agar mudah diuji)
 */
export function planInstances({ tasks, categories, from, to, existingKeys, makeId }) {
  const catName = (id) => (categories instanceof Map ? categories.get(id)?.name : categories?.[id]?.name) ?? 'Tanpa kategori';
  const seen = new Set(existingKeys);
  const out = [];
  for (const date of dateRange(from, to)) {
    for (const task of tasks) {
      if (!isScheduledOn(task, date)) continue;
      const key = instanceKey(task.id, date);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: makeId(),
        taskId: task.id,
        title: task.title,
        categoryId: task.categoryId,
        categoryName: catName(task.categoryId), // snapshot: tahan terhadap rename/hapus kategori
        priority: task.priority,
        scheduledTime: task.scheduledTime ?? null,
        date,
        completed: false,
        completedAt: null,
      });
    }
  }
  return out;
}

/**
 * Instance yang boleh dibuang saat template diedit/dihapus: hanya hari ini & mendatang yang
 * belum selesai. Tanggal lampau dan yang sudah selesai adalah riwayat dan tidak pernah disentuh.
 */
export const isPurgeable = (instance, today) => instance.date >= today && !instance.completed;

/**
 * Boleh dibangun ulang saat template DIEDIT: hari ini/mendatang, belum selesai, dan bukan keputusan per-hari
 * pengguna (dilewati / diubah hanya untuk tanggal itu). Keputusan per-hari tidak boleh hilang karena edit rutinitas.
 */
export const isRebuildable = (instance, today) => isPurgeable(instance, today) && !instance.skipped && !instance.overridden;

/** Keputusan per-hari yang tanggalnya sudah tidak termasuk jadwal template baru ikut dibersihkan. */
export const shouldRebuild = (instance, task, today) =>
  isRebuildable(instance, today) || (isPurgeable(instance, today) && !isScheduledOn(task, instance.date));
