import { db, newId } from '../db/db.js';
import { addDays } from '../utils/date.js';
import { planInstances, instanceKey, shouldRebuild } from '../utils/instancePlanner.js';
import { validateInstanceInput } from '../utils/taskValidation.js';
import { ValidationError } from './errors.js';

export const HORIZON_DAYS = 14;
const WATERMARK = 'generatedThrough';

async function existingKeysInRange(from, to) {
  const rows = await db.taskInstances.where('date').between(from, to, true, true).toArray();
  return new Set(rows.map((r) => instanceKey(r.taskId, r.date)));
}

async function categoryMap() {
  return new Map((await db.categories.toArray()).map((c) => [c.id, c]));
}

/**
 * Dipanggil saat aplikasi dibuka / tanggal berganti. Mengisi instance dari watermark terakhir
 * sampai today + HORIZON_DAYS, sehingga hari yang terlewat saat aplikasi tertutup tetap
 * tercatat sebagai terjadwal-belum-selesai (penting untuk statistik & streak).
 * Idempotent: aman dipanggil berkali-kali.
 */
export async function syncInstances(today, horizon = HORIZON_DAYS) {
  return db.transaction('rw', db.tasks, db.taskInstances, db.categories, db.appMeta, async () => {
    let mark = (await db.appMeta.get(WATERMARK))?.value;
    if (!mark) {
      // Tanpa watermark (mis. data hasil restore dari sumber lain) tetapi sudah ada instance:
      // lanjutkan dari instance terakhir yang tidak melewati hari ini, supaya tidak ada hari yang terlewat.
      mark = (await db.taskInstances.toArray()).reduce((m, i) => (i.date <= today && i.date > m ? i.date : m), '') || null;
    }
    const to = addDays(today, horizon);
    const from = mark ? addDays(mark, 1) : today;
    if (from > to) return 0;

    const active = (await db.tasks.toArray()).filter((t) => t.isActive !== false);
    const plan = planInstances({
      tasks: active, categories: await categoryMap(), from, to,
      existingKeys: await existingKeysInRange(from, to), makeId: newId,
    });
    if (plan.length) await db.taskInstances.bulkAdd(plan);
    await db.appMeta.put({ key: WATERMARK, value: to });
    return plan.length;
  });
}

/**
 * Setelah task dibuat/diubah. Instance LAMPAU & yang sudah selesai tidak disentuh (riwayat).
 * Instance hari ini/mendatang yang belum selesai dibuat ulang dari template terbaru.
 */
export async function rebuildFutureInstances(task, today, horizon = HORIZON_DAYS) {
  return db.transaction('rw', db.tasks, db.taskInstances, db.categories, db.appMeta, async () => {
    await db.taskInstances.where('taskId').equals(task.id).and((i) => shouldRebuild(i, task, today)).delete();
    const from = task.type === 'ONE_TIME' ? task.scheduledDate : task.scheduledDate > today ? task.scheduledDate : today;
    const horizonEnd = addDays(today, horizon);
    // Tugas sekali jalan hanya punya satu instance: selalu dibuat di tanggalnya, walau lebih jauh dari cakrawala.
    const to = task.type === 'ONE_TIME' && task.scheduledDate > horizonEnd ? task.scheduledDate : horizonEnd;
    if (from > to) return 0;
    const plan = planInstances({
      tasks: [task], categories: await categoryMap(), from, to,
      existingKeys: await existingKeysInRange(from, to), makeId: newId,
    });
    if (plan.length) await db.taskInstances.bulkAdd(plan);
    return plan.length;
  });
}

/** Ubah status checklist satu instance. Dibaca ulang di dalam transaksi agar klik ganda tetap konsisten. */
export async function toggleInstance(id) {
  return db.transaction('rw', db.taskInstances, async () => {
    const cur = await db.taskInstances.get(id);
    if (!cur || cur.skipped) return null; // yang dilewati harus dipulihkan dulu
    const completed = !cur.completed;
    await db.taskInstances.update(id, { completed, completedAt: completed ? Date.now() : null });
    return completed;
  });
}

/**
 * Menjamin instance untuk satu tanggal mendatang (di luar horizon) ada saat dilihat di halaman Tugas.
 * Tanggal lampau tidak pernah diisi ulang. Idempotent.
 */
export async function ensureInstancesForDate(date, today) {
  if (date < today) return 0;
  return db.transaction('rw', db.tasks, db.taskInstances, db.categories, async () => {
    const tasks = (await db.tasks.toArray()).filter((t) => t.isActive !== false);
    const plan = planInstances({
      tasks, categories: await categoryMap(), from: date, to: date,
      existingKeys: await existingKeysInRange(date, date), makeId: newId,
    });
    if (plan.length) await db.taskInstances.bulkAdd(plan);
    return plan.length;
  });
}

const fail = (msg) => new ValidationError({ instance: msg }, msg);

/** Melewati satu tanggal saja. Tidak dihitung gagal. Instance tetap ada (bertanda skipped) agar tidak dibuat ulang. */
export async function skipInstance(id) {
  return db.transaction('rw', db.taskInstances, async () => {
    const cur = await db.taskInstances.get(id);
    if (!cur) throw fail('Catatan tidak ditemukan.');
    if (cur.completed) throw fail('Tugas yang sudah selesai tidak bisa dilewati. Batalkan centang dulu.');
    await db.taskInstances.update(id, { skipped: true });
  });
}

export async function unskipInstance(id) {
  return db.transaction('rw', db.taskInstances, async () => {
    if (!(await db.taskInstances.get(id))) throw fail('Catatan tidak ditemukan.');
    await db.taskInstances.update(id, { skipped: false });
  });
}

/**
 * Mengubah satu tanggal saja (judul, kategori, jam). Rutinitasnya tidak berubah, dan perubahan ini
 * tidak tertimpa saat rutinitas diedit kemudian (overridden). Hanya hari ini/mendatang yang belum selesai.
 */
export async function updateInstanceOnce(id, input, today) {
  return db.transaction('rw', db.taskInstances, db.categories, async () => {
    const cur = await db.taskInstances.get(id);
    if (!cur) throw fail('Catatan tidak ditemukan.');
    if (cur.completed || cur.skipped || cur.date < today) {
      throw fail('Hanya tugas yang belum selesai, pada hari ini atau mendatang, yang bisa diubah untuk satu tanggal.');
    }
    const cats = await db.categories.toArray();
    const { valid, errors } = validateInstanceInput(input, cats.map((c) => c.id));
    if (!valid) throw new ValidationError(errors);
    const cat = cats.find((c) => c.id === input.categoryId);
    await db.taskInstances.update(id, {
      title: input.title.trim(), categoryId: cat.id, categoryName: cat.name,
      scheduledTime: input.scheduledTime || null, overridden: true,
    });
  });
}
