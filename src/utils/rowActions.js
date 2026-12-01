/**
 * Aksi yang tersedia pada satu baris checklist.
 * canSkip: rutinitas yang belum selesai (tanggal berapa pun, termasuk lampau: mengecualikan hari yang terlewat).
 * canEditOnce: rutinitas yang belum selesai pada hari ini/mendatang (mengubah masa lalu = menulis ulang riwayat).
 */
export function rowActions(instance, task, today) {
  const recurring = task?.type === 'RECURRING';
  const open = !instance.completed && !instance.skipped;
  return {
    hasTemplate: Boolean(task),
    canSkip: recurring && open,
    canRestore: Boolean(instance.skipped),
    canEditOnce: recurring && open && instance.date >= today,
  };
}
