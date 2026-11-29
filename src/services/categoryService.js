import { db, newId } from '../db/db.js';
import { canDeleteCategory, validateCategoryInput } from '../utils/categoryValidation.js';
import { rebuildFutureInstances } from './instanceService.js';
import { ValidationError } from './errors.js';

const TABLES = () => [db.tasks, db.taskInstances, db.categories, db.appMeta];
const clean = (i) => ({ name: i.name.trim(), color: i.color, icon: i.icon });

export async function createCategory(input) {
  return db.transaction('rw', db.categories, async () => {
    const { valid, errors } = validateCategoryInput(input, await db.categories.toArray());
    if (!valid) throw new ValidationError(errors);
    const cat = { id: newId(), ...clean(input), createdAt: Date.now() };
    await db.categories.add(cat);
    return cat;
  });
}

/** Mengubah kategori. Riwayat instance (tanggal lampau/selesai) tetap memakai nama lama; jadwal hari ini+ ikut diperbarui. */
export async function updateCategory(id, input, today) {
  return db.transaction('rw', ...TABLES(), async () => {
    const cats = await db.categories.toArray();
    const existing = cats.find((c) => c.id === id);
    if (!existing) throw new ValidationError({ name: 'Kategori tidak ditemukan.' });
    const { valid, errors } = validateCategoryInput(input, cats, id);
    if (!valid) throw new ValidationError(errors);
    const updated = { ...existing, ...clean(input) };
    await db.categories.put(updated);
    for (const t of (await db.tasks.toArray()).filter((t) => t.categoryId === id)) await rebuildFutureInstances(t, today);
    return updated;
  });
}

/**
 * Menghapus kategori. Bila masih dipakai template, wajib memilih reassignTo; template dipindahkan dan
 * jadwal hari ini+ dibangun ulang. Riwayat instance tidak berubah (snapshot nama kategori tetap).
 */
export async function deleteCategory(id, reassignTo, today) {
  await db.transaction('rw', ...TABLES(), async () => {
    const cats = await db.categories.toArray();
    const tasks = await db.tasks.toArray();
    const check = canDeleteCategory(cats, tasks, id);
    if (!check.ok) throw new ValidationError({ category: check.reason }, check.reason);

    let moved = [];
    if (check.usedBy > 0) {
      if (!reassignTo || reassignTo === id || !cats.some((c) => c.id === reassignTo)) {
        throw new ValidationError({ reassignTo: 'Pilih kategori pengganti.' }, 'Pilih kategori pengganti.');
      }
      moved = tasks.filter((t) => t.categoryId === id).map((t) => ({ ...t, categoryId: reassignTo, updatedAt: Date.now() }));
      for (const t of moved) await db.tasks.put(t);
    }
    await db.categories.delete(id);
    for (const t of moved) await rebuildFutureInstances(t, today);
  });
}
