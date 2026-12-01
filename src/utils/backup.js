import { PRIORITY_IDS, SCHEMA_VERSION } from './constants.js';
import { isValidDateStr } from './date.js';
import { TASK_TYPE, validateRecurrence } from './recurrence.js';
import { TIME_RE } from './taskValidation.js';

export const BACKUP_APP = 'dayflow';
export const STORES = ['tasks', 'taskInstances', 'categories', 'settings', 'appMeta'];

/**
 * Migrasi backup lama -> baru. Saat SCHEMA_VERSION naik, tambahkan fungsi di sini:
 *   { 1: (b) => { ...ubah b.data...; b.schemaVersion = 2; return b; } }
 */
export const MIGRATIONS = {};
const MAX_ERRORS = 20;

export const backupFilename = (dateStr) => `dayflow-backup-${dateStr}.json`;

export function createBackup(data, now = new Date()) {
  return {
    app: BACKUP_APP,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data: Object.fromEntries(STORES.map((s) => [s, data[s] ?? []])),
  };
}

export function migrateBackup(backup, migrations = MIGRATIONS, target = SCHEMA_VERSION) {
  let cur = backup;
  while (cur.schemaVersion < target) {
    const fn = migrations[cur.schemaVersion];
    if (!fn) throw new Error(`Tidak ada migrasi dari versi ${cur.schemaVersion}.`);
    const next = fn(structuredClone(cur));
    if (!(next.schemaVersion > cur.schemaVersion)) throw new Error('Migrasi tidak menaikkan versi.');
    cur = next;
  }
  return cur;
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;

function checkRecords(data, errors) {
  const add = (m) => { if (errors.length < MAX_ERRORS) errors.push(m); };
  const ids = (store, key = 'id') => {
    const seen = new Set();
    data[store].forEach((r, i) => {
      if (!isObj(r)) return add(`${store}[${i}]: bukan objek.`);
      if (!isStr(r[key])) return add(`${store}[${i}]: ${key} wajib berupa teks.`);
      if (seen.has(r[key])) add(`${store}: ${key} ganda (${r[key]}).`);
      seen.add(r[key]);
    });
    return seen;
  };
  const categoryIds = ids('categories');
  ids('tasks'); ids('taskInstances'); ids('settings', 'key'); ids('appMeta', 'key');
  if (data.categories.length === 0) add('categories: minimal satu kategori diperlukan.');

  data.categories.forEach((c, i) => {
    if (!isObj(c)) return;
    if (!isStr(c.name)) add(`categories[${i}]: nama wajib diisi.`);
    if (!isStr(c.color) || !isStr(c.icon)) add(`categories[${i}]: warna/ikon tidak valid.`);
  });
  data.tasks.forEach((t, i) => {
    if (!isObj(t)) return;
    const w = `tasks[${i}]`;
    if (!isStr(t.title)) add(`${w}: judul wajib diisi.`);
    if (!categoryIds.has(t.categoryId)) add(`${w}: kategori tidak ditemukan.`);
    if (!PRIORITY_IDS.includes(t.priority)) add(`${w}: prioritas tidak valid.`);
    if (!Object.values(TASK_TYPE).includes(t.type)) add(`${w}: jenis tugas tidak valid.`);
    if (!isValidDateStr(t.scheduledDate)) add(`${w}: tanggal tidak valid.`);
    if (t.scheduledTime && !TIME_RE.test(t.scheduledTime)) add(`${w}: jam tidak valid.`);
    if (typeof t.isActive !== 'boolean') add(`${w}: isActive harus true/false.`);
    const rec = validateRecurrence(t.type, t.recurrence);
    if (rec) add(`${w}: jadwal tidak valid (${rec})`);
  });
  const pairs = new Set();
  data.taskInstances.forEach((x, i) => {
    if (!isObj(x)) return;
    const w = `taskInstances[${i}]`;
    if (!isStr(x.taskId)) add(`${w}: taskId wajib diisi.`);
    if (!isStr(x.title) || !isStr(x.categoryName) || !isStr(x.categoryId)) add(`${w}: snapshot tidak lengkap.`);
    if (!PRIORITY_IDS.includes(x.priority)) add(`${w}: prioritas tidak valid.`);
    if (!isValidDateStr(x.date)) add(`${w}: tanggal tidak valid.`);
    if (typeof x.completed !== 'boolean') add(`${w}: completed harus true/false.`);
    if (x.completedAt !== null && typeof x.completedAt !== 'number') add(`${w}: completedAt tidak valid.`);
    for (const flag of ['skipped', 'overridden']) if (x[flag] !== undefined && typeof x[flag] !== 'boolean') add(`${w}: ${flag} harus true/false.`);
    const key = `${x.taskId}|${x.date}`;
    if (pairs.has(key)) add(`taskInstances: instance ganda untuk tugas ${x.taskId} pada ${x.date}.`);
    pairs.add(key);
  });
}

/**
 * Memeriksa file backup SEBELUM menyentuh database.
 * @returns {{valid: boolean, errors: string[], backup?: object, counts?: Record<string, number>}}
 */
export function validateBackup(raw) {
  const fail = (...errors) => ({ valid: false, errors });
  if (!isObj(raw) || raw.app !== BACKUP_APP) return fail('Bukan file backup DayFlow.');
  if (!Number.isInteger(raw.schemaVersion) || raw.schemaVersion < 1) return fail('Versi skema backup tidak valid.');
  if (raw.schemaVersion > SCHEMA_VERSION) return fail('Backup dibuat oleh versi DayFlow yang lebih baru. Perbarui aplikasi terlebih dahulu.');

  let backup;
  try { backup = migrateBackup(raw); } catch (e) { return fail(e.message); }

  if (!isObj(backup.data)) return fail('Isi data backup tidak ditemukan.');
  const missing = STORES.filter((s) => !Array.isArray(backup.data[s]));
  if (missing.length) return fail(`Data berikut hilang atau rusak: ${missing.join(', ')}.`);

  const errors = [];
  checkRecords(backup.data, errors);
  if (errors.length) return { valid: false, errors };
  return { valid: true, errors: [], backup, counts: Object.fromEntries(STORES.map((s) => [s, backup.data[s].length])) };
}

/** Teks mentah (isi file) -> hasil validasi. Tidak pernah melempar. */
export function parseBackupText(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { return { valid: false, errors: ['File bukan JSON yang valid.'] }; }
  return validateBackup(raw);
}
