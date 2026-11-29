// Tes integrasi Phase 4 terhadap Dexie (fake-indexeddb menyediakan IndexedDB di Node).
import 'fake-indexeddb/auto';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { seedIfNeeded } from '../src/db/seed.js';
import { syncInstances, toggleInstance } from '../src/services/instanceService.js';
import { createTask } from '../src/services/taskService.js';
import { createCategory, deleteCategory, updateCategory } from '../src/services/categoryService.js';
import { exportBackupJson, exportCsv, resetAllData, restoreBackup } from '../src/services/backupService.js';
import { getSetting, setSetting } from '../src/services/settingsService.js';
import { ValidationError } from '../src/services/errors.js';
import { parseBackupText } from '../src/utils/backup.js';

const TODAY = '2026-11-25';
let work;
beforeEach(async () => {
  await Promise.all([db.tasks.clear(), db.taskInstances.clear(), db.categories.clear(), db.settings.clear(), db.appMeta.clear()]);
  await seedIfNeeded();
  work = (await db.categories.toArray()).find((c) => c.name === 'Work');
});
const input = (o = {}) => ({ title: 'Lari', description: '', categoryId: work.id, priority: 'high', type: 'RECURRING', scheduledDate: '2026-11-23', scheduledTime: '', recurrence: { kind: 'daily' }, ...o });
const snapshot = async () => Object.fromEntries(await Promise.all(['tasks', 'taskInstances', 'categories', 'settings', 'appMeta'].map(async (s) => [s, (await db[s].toArray()).sort((a, b) => String(a.id ?? a.key).localeCompare(String(b.id ?? b.key)))])));

test('backup -> kosongkan -> restore: seluruh data identik, tanpa duplikat instance', async () => {
  const t = await createTask(input(), TODAY);
  const [first] = (await db.taskInstances.where('taskId').equals(t.id).toArray()).sort((a, b) => a.date.localeCompare(b.date));
  await toggleInstance(first.id);
  await setSetting('theme', 'light'); await setSetting('weekStart', 0);
  await syncInstances(TODAY);
  const before = await snapshot();

  const { content, counts } = await exportBackupJson(new Date(2026, 10, 25));
  assert.equal(counts.tasks, 1);
  const parsed = parseBackupText(content);
  assert.equal(parsed.valid, true, parsed.errors.join('; '));

  await resetAllData();
  assert.equal(await db.tasks.count(), 0);
  await restoreBackup(parsed.backup, TODAY);

  assert.deepEqual(await snapshot(), before);
  const list = await db.taskInstances.toArray();
  assert.equal(new Set(list.map((i) => `${i.taskId}|${i.date}`)).size, list.length);
  assert.equal(await getSetting('theme'), 'light');
  assert.equal((await db.taskInstances.get(first.id)).completed, true);
});

test('restore backup lama melengkapi hari yang terlewat sebagai belum selesai', async () => {
  const t = await createTask(input(), '2026-11-23');
  const { content } = await exportBackupJson();
  await resetAllData();
  await restoreBackup(parseBackupText(content).backup, '2026-12-20'); // aplikasi baru dibuka jauh setelah backup
  const dates = (await db.taskInstances.where('taskId').equals(t.id).toArray()).map((i) => i.date);
  assert.ok(dates.includes('2026-12-10') && dates.includes('2026-12-20'));
  assert.equal(new Set(dates).size, dates.length);
});

test('reset: semua data hilang, kategori default dibuat ulang, pengaturan kosong', async () => {
  await createTask(input(), TODAY);
  await setSetting('theme', 'light');
  await resetAllData();
  assert.equal(await db.tasks.count(), 0);
  assert.equal(await db.taskInstances.count(), 0);
  assert.equal(await db.settings.count(), 0);
  assert.equal(await db.categories.count(), 6);
});

test('ekspor CSV: BOM, header, satu baris per instance', async () => {
  const t = await createTask(input({ type: 'ONE_TIME', recurrence: { kind: 'none' }, scheduledDate: TODAY }), TODAY);
  const { content, rows } = await exportCsv(new Date(2026, 10, 25));
  assert.equal(rows, 1);
  assert.ok(content.startsWith('\uFEFFTanggal,Judul'));
  assert.ok(content.includes('Belum selesai') && content.includes(t.id));
});

test('kategori: tambah, nama ganda ditolak', async () => {
  const c = await createCategory({ name: 'Hobi', color: '#38bdf8', icon: 'Music' });
  assert.equal((await db.categories.get(c.id)).name, 'Hobi');
  await assert.rejects(createCategory({ name: 'hobi', color: '#38bdf8', icon: 'Music' }), (e) => e instanceof ValidationError && Boolean(e.errors.name));
  assert.equal(await db.categories.count(), 7);
});

test('ubah nama kategori: riwayat tetap nama lama, jadwal hari ini+ memakai nama baru', async () => {
  const t = await createTask(input(), '2026-11-23');
  await updateCategory(work.id, { name: 'Pekerjaan', color: work.color, icon: work.icon }, TODAY);
  const list = await db.taskInstances.where('taskId').equals(t.id).toArray();
  assert.ok(list.filter((i) => i.date < TODAY).every((i) => i.categoryName === 'Work'));
  assert.ok(list.filter((i) => i.date >= TODAY).every((i) => i.categoryName === 'Pekerjaan'));
});

test('hapus kategori terpakai: wajib pilih pengganti; riwayat utuh; template & jadwal mendatang berpindah', async () => {
  const t = await createTask(input(), '2026-11-23');
  const other = (await db.categories.toArray()).find((c) => c.name === 'Personal');
  const pastBefore = (await db.taskInstances.toArray()).filter((i) => i.date < TODAY);
  await assert.rejects(deleteCategory(work.id, null, TODAY), (e) => e instanceof ValidationError && Boolean(e.errors.reassignTo));
  assert.ok(await db.categories.get(work.id), 'belum terhapus bila validasi gagal');
  await deleteCategory(work.id, other.id, TODAY);
  assert.equal(await db.categories.get(work.id), undefined);
  assert.equal((await db.tasks.get(t.id)).categoryId, other.id);
  const list = await db.taskInstances.where('taskId').equals(t.id).toArray();
  assert.deepEqual(list.filter((i) => i.date < TODAY), pastBefore);          // riwayat persis sama
  assert.ok(pastBefore.every((i) => i.categoryName === 'Work' && i.categoryId === work.id));
  assert.ok(list.filter((i) => i.date >= TODAY).every((i) => i.categoryId === other.id && i.categoryName === 'Personal'));
});

test('hapus kategori tak terpakai berhasil; kategori terakhir tidak boleh dihapus', async () => {
  const hobby = await createCategory({ name: 'Hobi', color: '#38bdf8', icon: 'Music' });
  await deleteCategory(hobby.id, null, TODAY);
  assert.equal(await db.categories.get(hobby.id), undefined);
  const all = await db.categories.toArray();
  for (const c of all.slice(1)) await deleteCategory(c.id, null, TODAY);
  assert.equal(await db.categories.count(), 1);
  await assert.rejects(deleteCategory(all[0].id, null, TODAY), (e) => e instanceof ValidationError && /Minimal/.test(e.message));
});

test('pengaturan tersimpan dan dibaca kembali', async () => {
  assert.equal(await getSetting('weekStart', 1), 1);
  await setSetting('weekStart', 0);
  assert.equal(await getSetting('weekStart', 1), 0);
});
