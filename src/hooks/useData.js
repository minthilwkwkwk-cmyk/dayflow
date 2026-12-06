import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.js';
import { sortCategories } from '../utils/categoryValidation.js';

// Semua hook mengembalikan undefined selama memuat (gunakan untuk loading state) dan
// otomatis diperbarui saat IndexedDB berubah.
export const useCategories = () => useLiveQuery(async () => sortCategories(await db.categories.toArray()), []);
export const useTasks = () => useLiveQuery(() => db.tasks.toArray(), []);
export const useInstancesOn = (date) =>
  useLiveQuery(() => db.taskInstances.where('date').equals(date).toArray(), [date]);
export const useInstancesBetween = (from, to) =>
  useLiveQuery(() => db.taskInstances.where('date').between(from, to, true, true).toArray(), [from, to]);
export const useInstancesUpTo = (date) =>
  useLiveQuery(() => db.taskInstances.where('date').belowOrEqual(date).toArray(), [date]);

/** Preferensi awal minggu: 1 = Senin (default), 0 = Minggu. */
export function useWeekStart() {
  const row = useLiveQuery(() => db.settings.get('weekStart'), []);
  return row?.value === 0 ? 0 : 1;
}

/** Kategori yang terakhir dipakai saat membuat tugas (id) atau null. Dipakai sebagai bawaan agar menambah tugas cukup mengetik judul. */
export function useLastCategory() {
  const row = useLiveQuery(() => db.settings.get('lastCategory'), []);
  return row?.value ?? null;
}
