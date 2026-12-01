import { isValidDateStr } from './date.js';
import { PRIORITY_IDS } from './constants.js';
import { TASK_TYPE, validateRecurrence } from './recurrence.js';

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** @returns {{valid: boolean, errors: Record<string,string>}} */
export function validateTaskInput(input, categoryIds) {
  const errors = {};
  const title = (input.title ?? '').trim();
  if (!title) errors.title = 'Judul wajib diisi.';
  else if (title.length > 100) errors.title = 'Judul maksimal 100 karakter.';
  if ((input.description ?? '').length > 500) errors.description = 'Deskripsi maksimal 500 karakter.';
  if (!categoryIds.includes(input.categoryId)) errors.categoryId = 'Pilih kategori.';
  if (!PRIORITY_IDS.includes(input.priority)) errors.priority = 'Pilih prioritas.';
  if (!Object.values(TASK_TYPE).includes(input.type)) errors.type = 'Pilih jenis tugas.';
  if (!isValidDateStr(input.scheduledDate)) errors.scheduledDate = 'Tanggal tidak valid.';
  if (input.scheduledTime && !TIME_RE.test(input.scheduledTime)) errors.scheduledTime = 'Format jam tidak valid.';
  const recErr = validateRecurrence(input.type, input.recurrence);
  if (recErr) errors.recurrence = recErr;
  return { valid: Object.keys(errors).length === 0, errors };
}

/** Membersihkan input yang sudah valid menjadi field template task. */
export function normalizeTaskInput(input) {
  const oneTime = input.type === TASK_TYPE.ONE_TIME;
  const rec = input.recurrence || {};
  let recurrence = { kind: 'none' };
  if (!oneTime) {
    if (rec.kind === 'daily') recurrence = { kind: 'daily' };
    if (rec.kind === 'weekdays') recurrence = { kind: 'weekdays', weekdays: [...new Set(rec.weekdays)].sort((a, b) => a - b) };
    if (rec.kind === 'custom') recurrence = { kind: 'custom', interval: Number(rec.interval) };
  }
  return {
    title: input.title.trim(),
    description: (input.description ?? '').trim(),
    categoryId: input.categoryId,
    priority: input.priority,
    type: input.type,
    scheduledDate: input.scheduledDate,
    scheduledTime: input.scheduledTime || null,
    recurrence,
  };
}

/** Perubahan untuk satu tanggal saja: hanya field snapshot yang tampil di checklist. */
export function validateInstanceInput(input, categoryIds) {
  const errors = {};
  const title = (input.title ?? '').trim();
  if (!title) errors.title = 'Judul wajib diisi.';
  else if (title.length > 100) errors.title = 'Judul maksimal 100 karakter.';
  if (!categoryIds.includes(input.categoryId)) errors.categoryId = 'Pilih kategori.';
  if (!PRIORITY_IDS.includes(input.priority)) errors.priority = 'Pilih prioritas.';
  if (input.scheduledTime && !TIME_RE.test(input.scheduledTime)) errors.scheduledTime = 'Format jam tidak valid.';
  return { valid: Object.keys(errors).length === 0, errors };
}
