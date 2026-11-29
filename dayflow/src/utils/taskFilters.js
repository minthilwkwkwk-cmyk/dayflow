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

/** status: 'all' | 'done' | 'pending' */
export function filterInstances(instances, f = DEFAULT_FILTERS) {
  const q = (f.search ?? '').trim().toLowerCase();
  return instances.filter(
    (i) =>
      (f.categoryId === 'all' || i.categoryId === f.categoryId) &&
      (f.priority === 'all' || i.priority === f.priority) &&
      (f.status === 'all' || (f.status === 'done' ? i.completed : !i.completed)) &&
      (!q || has(i.title, q))
  );
}

/** Belum selesai dulu; lalu prioritas; lalu jam (tanpa jam di akhir); lalu judul. */
export function sortInstances(instances) {
  const rank = (p) => PRIORITIES[p]?.rank ?? 9;
  return [...instances].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      rank(a.priority) - rank(b.priority) ||
      (a.scheduledTime ?? '99:99').localeCompare(b.scheduledTime ?? '99:99') ||
      a.title.localeCompare(b.title, 'id')
  );
}
