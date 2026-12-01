import { db, newId } from '../db/db.js';
import { validateTaskInput, normalizeTaskInput } from '../utils/taskValidation.js';
import { isPurgeable } from '../utils/instancePlanner.js';
import { rebuildFutureInstances } from './instanceService.js';
import { ValidationError } from './errors.js';

export { ValidationError };

async function validated(input) {
  const ids = (await db.categories.toArray()).map((c) => c.id);
  const { valid, errors } = validateTaskInput(input, ids);
  if (!valid) throw new ValidationError(errors);
  return normalizeTaskInput(input);
}

const writeTables = () => [db.tasks, db.taskInstances, db.categories, db.appMeta];

/** Membuat template + instance hari ini/mendatang (idempotent). */
export async function createTask(input, today) {
  const data = await validated(input);
  const now = Date.now();
  const task = { id: newId(), ...data, isActive: true, createdAt: now, updatedAt: now };
  await db.transaction('rw', ...writeTables(), async () => {
    await db.tasks.add(task);
    await rebuildFutureInstances(task, today);
  });
  return task;
}

/** Mengubah template. Riwayat (tanggal lampau & yang selesai) tidak berubah. */
export async function updateTask(id, input, today) {
  const data = await validated(input);
  return db.transaction('rw', ...writeTables(), async () => {
    const existing = await db.tasks.get(id);
    if (!existing) throw new Error('Tugas tidak ditemukan.');
    const task = { ...existing, ...data, updatedAt: Date.now() };
    await db.tasks.put(task);
    await rebuildFutureInstances(task, today);
    return task;
  });
}

/**
 * Menghapus template. Riwayat tetap ada; hanya jadwal hari ini/mendatang yang belum selesai dibuang.
 * Mengembalikan snapshot ({ task, purged }) yang dapat diberikan ke undoDeleteTask.
 */
export async function deleteTask(id, today) {
  return db.transaction('rw', db.tasks, db.taskInstances, async () => {
    const task = await db.tasks.get(id);
    const purgeable = db.taskInstances.where('taskId').equals(id).and((i) => isPurgeable(i, today));
    const purged = await purgeable.toArray();
    await purgeable.delete();
    await db.tasks.delete(id);
    return { task, purged };
  });
}

/** Mengembalikan tugas yang baru dihapus beserta jadwal yang ikut terbuang. Aman dipanggil dua kali. */
export async function undoDeleteTask({ task, purged }) {
  if (!task) return;
  await db.transaction('rw', db.tasks, db.taskInstances, db.categories, async () => {
    if (!(await db.categories.get(task.categoryId))) {
      throw new Error('Kategori tugas ini sudah dihapus, jadi tugas tidak bisa dikembalikan.');
    }
    await db.tasks.put(task);
    const have = new Set((await db.taskInstances.where('taskId').equals(task.id).toArray()).map((i) => i.date));
    const restore = purged.filter((i) => !have.has(i.date));
    if (restore.length) await db.taskInstances.bulkAdd(restore);
  });
}
