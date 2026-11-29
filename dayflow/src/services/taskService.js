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

/** Menghapus template. Riwayat tetap ada; hanya jadwal hari ini/mendatang yang belum selesai dibuang. */
export async function deleteTask(id, today) {
  await db.transaction('rw', db.tasks, db.taskInstances, async () => {
    await db.taskInstances.where('taskId').equals(id).and((i) => isPurgeable(i, today)).delete();
    await db.tasks.delete(id);
  });
}
