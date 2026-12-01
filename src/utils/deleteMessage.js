import { isPurgeable } from './instancePlanner.js';

/**
 * Pesan setelah tugas dihapus dari baris checklist. Menghapus tugas = menghapus templatenya dari jadwal;
 * catatan lampau/selesai tetap menjadi riwayat, sehingga pesannya harus jujur bila baris itu tetap terlihat.
 */
export function deleteMessage(task, instance, today) {
  const name = `"${task.title}"`;
  if (!isPurgeable(instance, today)) return `${name} dihapus dari jadwal. Catatan tanggal ini tetap tersimpan sebagai riwayat.`;
  return task.type === 'RECURRING' ? `${name} dihapus dari hari ini dan seterusnya. Riwayat tetap tersimpan.` : `${name} dihapus.`;
}
