import { describeRecurrence, nextOccurrence, TASK_TYPE } from './recurrence.js';
import { formatDateID } from './format.js';

/** Tanggal tempat tugas pertama kali akan tampil di checklist (untuk tombol "Lihat"). */
export function saveTarget(task, today) {
  if (task.type === TASK_TYPE.ONE_TIME) return task.scheduledDate;
  return nextOccurrence(task, task.scheduledDate > today ? task.scheduledDate : today);
}

/**
 * Pesan setelah menyimpan agar pengguna tahu kapan tugas akan muncul. Penting untuk tugas jauh hari,
 * yang tidak terlihat di daftar hari ini.
 * @returns {{ text: string, target: string | null }}
 */
export function saveMessage(task, { created, today }) {
  const target = saveTarget(task, today);
  const name = `"${task.title}"`;
  const verb = created ? 'tersimpan' : 'diperbarui';
  if (task.type === TASK_TYPE.ONE_TIME) return { text: `${name} ${verb} untuk ${formatDateID(task.scheduledDate)}.`, target };
  const rule = describeRecurrence(task);
  return { text: target ? `${name} ${verb}: ${rule}, mulai ${formatDateID(target)}.` : `${name} ${verb}: ${rule}.`, target };
}
