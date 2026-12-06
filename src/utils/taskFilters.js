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

const STATUS_LABEL = { pending: 'Belum selesai', done: 'Selesai', skipped: 'Dilewati' };

/**
 * Filter yang sedang aktif (kategori, status) sebagai daftar { key, label } untuk badge dan chip.
 * Pencarian tidak dihitung: kolomnya sendiri sudah terlihat.
 */
export function describeFilters(f, categories = []) {
  const out = [];
  if (f.categoryId !== DEFAULT_FILTERS.categoryId) out.push({ key: 'categoryId', label: categories.find((c) => c.id === f.categoryId)?.name ?? 'Kategori terhapus' });
  if (f.status !== DEFAULT_FILTERS.status) out.push({ key: 'status', label: STATUS_LABEL[f.status] ?? f.status });
  return out;
}
