import { PRIORITIES } from './constants.js';

export const DEFAULT_FILTERS = { categoryId: 'all', priority: 'all', status: 'all', search: '' };

const has = (text, q) => (text ?? '').toLowerCase().includes(q);

export function filterTasks(tasks, f = DEFAULT_FILTERS) {
  const q = (f.search ?? '').trim().toLowerCase();
  return tasks.filter(
    (t) =>
      (f.categoryId === 'all' || t.categoryId === f.categoryId) &&
      (f.priority === 'all' || t.priority === f.priority) &&
      (!q || has(t.title, q) || has(t.description, q))
  );
}

/** status: 'all' | 'done' | 'pending' | 'skipped' (pending tidak mencakup yang dilewati) */
export function filterInstances(instances, f = DEFAULT_FILTERS) {
  const q = (f.search ?? '').trim().toLowerCase();
  return instances.filter(
    (i) =>
      (f.categoryId === 'all' || i.categoryId === f.categoryId) &&
      (f.priority === 'all' || i.priority === f.priority) &&
      (f.status === 'all' || (f.status === 'done' ? i.completed : f.status === 'skipped' ? Boolean(i.skipped) : !i.completed && !i.skipped)) &&
      (!q || has(i.title, q))
  );
}

/** Belum selesai dulu; lalu prioritas; lalu jam (tanpa jam di akhir); lalu judul. */
export function sortInstances(instances) {
  const state = (i) => (i.skipped ? 2 : i.completed ? 1 : 0); // belum selesai, selesai, dilewati
  const rank = (p) => PRIORITIES[p]?.rank ?? 9;
  return [...instances].sort(
    (a, b) =>
      state(a) - state(b) ||
      rank(a.priority) - rank(b.priority) ||
      (a.scheduledTime ?? '99:99').localeCompare(b.scheduledTime ?? '99:99') ||
      a.title.localeCompare(b.title, 'id')
  );
}
