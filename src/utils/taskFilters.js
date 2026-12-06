export const DEFAULT_FILTERS = { categoryId: 'all', status: 'all', search: '' };

const has = (text, q) => (text ?? '').toLowerCase().includes(q);

/** status: 'all' | 'done' | 'pending' | 'skipped' (pending tidak mencakup yang dilewati) */
export function filterInstances(instances, f = DEFAULT_FILTERS) {
  const q = (f.search ?? '').trim().toLowerCase();
  return instances.filter(
    (i) =>
      (f.categoryId === 'all' || i.categoryId === f.categoryId) &&
      (f.status === 'all' || (f.status === 'done' ? i.completed : f.status === 'skipped' ? Boolean(i.skipped) : !i.completed && !i.skipped)) &&
      (!q || has(i.title, q))
  );
}

/** Belum selesai, selesai, dilewati; lalu jam (tanpa jam di akhir); lalu judul. */
export function sortInstances(instances) {
  const state = (i) => (i.skipped ? 2 : i.completed ? 1 : 0);
  return [...instances].sort(
    (a, b) =>
      state(a) - state(b) ||
      (a.scheduledTime ?? '99:99').localeCompare(b.scheduledTime ?? '99:99') ||
      a.title.localeCompare(b.title, 'id')
  );
}
