import { addDays, diffDays, weekdayOf } from './date.js';
import { WEEKDAY_LABELS, WEEKDAY_ORDER } from './constants.js';

/**
 * Bentuk task.recurrence:
 *  { kind: 'none' }                                  -> dipakai type ONE_TIME
 *  { kind: 'daily' }                                 -> setiap hari
 *  { kind: 'weekdays', weekdays: [1,2,3,4,5,6] }     -> hari terpilih (0=Min..6=Sab)
 *  { kind: 'custom', interval: 3 }                   -> tiap N hari sejak scheduledDate
 */
export const TASK_TYPE = { RECURRING: 'RECURRING', ONE_TIME: 'ONE_TIME' };
export const RECURRENCE_KIND = { NONE: 'none', DAILY: 'daily', WEEKDAYS: 'weekdays', CUSTOM: 'custom' };

export function validateRecurrence(type, rec) {
  if (type === TASK_TYPE.ONE_TIME) return null;
  if (!rec || !Object.values(RECURRENCE_KIND).includes(rec.kind) || rec.kind === 'none') {
    return 'Pilih jadwal pengulangan.';
  }
  if (rec.kind === 'weekdays') {
    if (!Array.isArray(rec.weekdays) || rec.weekdays.length === 0) return 'Pilih minimal satu hari.';
    if (rec.weekdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return 'Hari tidak valid.';
  }
  if (rec.kind === 'custom' && !(Number.isInteger(rec.interval) && rec.interval >= 1)) {
    return 'Interval minimal 1 hari.';
  }
  return null;
}

/** Apakah template task terjadwal pada tanggal tertentu? Fungsi murni. */
export function isScheduledOn(task, date) {
  if (!task || task.isActive === false) return false;
  if (task.type === TASK_TYPE.ONE_TIME) return task.scheduledDate === date;

  const sinceStart = diffDays(task.scheduledDate, date);
  if (sinceStart < 0) return false; // belum mulai
  const rec = task.recurrence || { kind: 'none' };
  switch (rec.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return rec.weekdays.includes(weekdayOf(date));
    case 'custom':
      return sinceStart % rec.interval === 0;
    default:
      return false;
  }
}


export function describeRecurrence(task) {
  if (task.type === TASK_TYPE.ONE_TIME) return 'Sekali';
  const rec = task.recurrence || {};
  if (rec.kind === 'daily') return 'Setiap hari';
  if (rec.kind === 'weekdays') {
    return WEEKDAY_ORDER.filter((d) => rec.weekdays.includes(d)).map((d) => WEEKDAY_LABELS[d]).join(', ');
  }
  if (rec.kind === 'custom') return `Setiap ${rec.interval} hari`;
  return '-';
}

/** Tanggal terjadwal pertama pada/setelah `from` (paling jauh ~2 tahun). null bila tidak ada. */
export function nextOccurrence(task, from, horizonDays = 800) {
  for (let i = 0; i <= horizonDays; i++) {
    const d = addDays(from, i);
    if (isScheduledOn(task, d)) return d;
  }
  return null;
}
