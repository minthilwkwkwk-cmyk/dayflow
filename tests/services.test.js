// Tes integrasi service terhadap Dexie. fake-indexeddb menyediakan IndexedDB di Node.
import 'fake-indexeddb/auto';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { seedIfNeeded } from '../src/db/seed.js';
import { syncInstances, toggleInstance, ensureInstancesForDate } from '../src/services/instanceService.js';
import { createTask, updateTask, deleteTask, ValidationError } from '../src/services/taskService.js';
import { dateRange, weekdayOf } from '../src/utils/date.js';
import { DEFAULT_CATEGORIES } from '../src/db/seed.js';
import { createCategory } from '../src/services/categoryService.js';
import { sortCategories } from '../src/utils/categoryValidation.js';

const TODAY = '2026-11-23'; // Senin
let catId;

beforeEach(async () => {
  await Promise.all([db.tasks.clear(), db.taskInstances.clear(), db.categories.clear(), db.settings.clear(), db.appMeta.clear()]);
  await seedIfNeeded();
  catId = (await db.categories.toArray()).find((c) => c.name === 'Work').id; // jangan andalkan urutan: IndexedDB mengurutkan menurut UUID
});

const input = (o = {}) => ({
  title: 'Membaca buku', description: '', categoryId: catId, priority: 'medium', type: 'RECURRING',
  scheduledDate: TODAY, scheduledTime: '', recurrence: { kind: 'weekdays', weekdays: [1, 2, 3, 4, 5, 6] }, ...o,
});
const instancesOf = async (taskId) => (await db.taskInstances.where('taskId').equals(taskId).toArray()).sort((a, b) => a.date.localeCompare(b.date));
const noDuplicates = (list) => assert.equal(new Set(list.map((i) => `${i.taskId}|${i.date}`)).size, list.length);

test('one-time: tepat satu instance pada tanggalnya', async () => {
  const t = await createTask(input({ type: 'ONE_TIME', scheduledDate: '2026-11-25', recurrence: { kind: 'none' } }), TODAY);
  const list = await instancesOf(t.id);
  assert.deepEqual(list.map((i) => i.date), ['2026-11-25']);
  assert.equal(list[0].completed, false);
  assert.equal(list[0].categoryName, 'Work');
});

test('rutin Senin-Sabtu: instance hanya di hari terjadwal, tanpa duplikat meski dipanggil berulang', async () => {
  const t = await createTask(input(), TODAY);
  await syncInstances(TODAY);
  await syncInstances(TODAY);
  await updateTask(t.id, input(), TODAY); // rebuild tanpa perubahan
  const list = await instancesOf(t.id);
  assert.ok(list.length > 0);
  assert.ok(list.every((i) => weekdayOf(i.date) !== 0), 'tidak ada instance hari Minggu');
  noDuplicates(list);
  const expected = dateRange(TODAY, list.at(-1).date).filter((d) => weekdayOf(d) !== 0);
  assert.deepEqual(list.map((i) => i.date), expected);
});

test('checklist terisolasi per tanggal & tersimpan; toggle dua kali mengembalikan', async () => {
  const t = await createTask(input(), TODAY);
  const [d1, d2] = await instancesOf(t.id);
  assert.equal(await toggleInstance(d1.id), true);
  const [a, b] = await instancesOf(t.id);
  assert.equal(a.completed, true);
  assert.ok(typeof a.completedAt === 'number');
  assert.equal(b.completed, false);
  assert.equal(b.completedAt, null);
  assert.equal(await toggleInstance(d1.id), false);
  assert.equal((await instancesOf(t.id))[0].completedAt, null);
  assert.equal(await toggleInstance('tidak-ada'), null);
});

test('tugas belum selesai tetap di tanggal asal dan tidak dipindah saat hari berganti', async () => {
  const t = await createTask(input(), TODAY);
  const before = await instancesOf(t.id);
  await syncInstances('2026-11-26');
  const after = await instancesOf(t.id);
  const first = after.find((i) => i.date === TODAY);
  assert.equal(first.completed, false);
  assert.equal(first.id, before[0].id); // instance yang sama, bukan salinan baru
  noDuplicates(after);
  assert.equal(after.filter((i) => i.date === '2026-11-26').length, 1);
});

test('edit template tidak mengubah riwayat; hari ini/mendatang yang belum selesai ikut berubah', async () => {
  const t = await createTask(input(), TODAY);
  const day = '2026-11-25';
  const done = (await instancesOf(t.id)).find((i) => i.date === day);
  await toggleInstance(done.id);
  await updateTask(t.id, input({ title: 'Judul baru', scheduledTime: '08:00' }), day);
  const list = await instancesOf(t.id);
  const byDate = (d) => list.find((i) => i.date === d);
  assert.equal(byDate('2026-11-23').title, 'Membaca buku');  // lampau = riwayat
  assert.equal(byDate('2026-11-24').title, 'Membaca buku');
  assert.equal(byDate(day).title, 'Membaca buku');            // sudah selesai = riwayat
  assert.equal(byDate(day).completed, true);
  assert.equal(byDate('2026-11-26').title, 'Judul baru');     // mendatang & belum selesai
  assert.equal(byDate('2026-11-26').scheduledTime, '08:00');   // perubahan jam ikut ke jadwal mendatang
  assert.equal(byDate('2026-11-24').scheduledTime, null);       // riwayat tidak berubah
  noDuplicates(list);
});

test('ubah jadwal: instance mendatang dibangun ulang, riwayat tetap', async () => {
  const t = await createTask(input(), TODAY);
  const day = '2026-11-25';
  await updateTask(t.id, input({ recurrence: { kind: 'weekdays', weekdays: [1] } }), day); // hanya Senin
  const list = await instancesOf(t.id);
  assert.ok(list.some((i) => i.date === '2026-11-24'), 'riwayat Selasa masih ada');
  const future = list.filter((i) => i.date >= day);
  assert.ok(future.length > 0 && future.every((i) => weekdayOf(i.date) === 1));
  noDuplicates(list);
});

test('hapus template: riwayat tetap, jadwal mendatang yang belum selesai hilang, selesai hari ini tetap', async () => {
  const t = await createTask(input(), TODAY);
  const day = '2026-11-25';
  const today = (await instancesOf(t.id)).find((i) => i.date === day);
  await toggleInstance(today.id);
  await deleteTask(t.id, day);
  assert.equal(await db.tasks.get(t.id), undefined);
  const list = await instancesOf(t.id);
  assert.deepEqual(list.map((i) => i.date), ['2026-11-23', '2026-11-24', '2026-11-25']);
  assert.equal(list[2].completed, true);
});

test('ensureInstancesForDate: mengisi tanggal jauh ke depan satu kali, tidak pernah mengisi masa lalu', async () => {
  await createTask(input(), TODAY);
  const far = '2027-02-01'; // Senin
  assert.equal(await ensureInstancesForDate(far, TODAY), 1);
  assert.equal(await ensureInstancesForDate(far, TODAY), 0);
  assert.equal(await ensureInstancesForDate('2026-11-01', TODAY), 0);
  noDuplicates(await db.taskInstances.toArray());
});

test('validasi gagal melempar ValidationError dan tidak menulis apa pun', async () => {
  await assert.rejects(createTask(input({ title: '   ', categoryId: 'tidak-ada' }), TODAY), (e) => {
    assert.ok(e instanceof ValidationError);
    assert.ok(e.errors.title);
    assert.ok(e.errors.categoryId);
    return true;
  });
  assert.equal(await db.tasks.count(), 0);
  assert.equal(await db.taskInstances.count(), 0);
});

test('seed kategori default hanya sekali', async () => {
  await seedIfNeeded();
  await seedIfNeeded();
  assert.equal(await db.categories.count(), 6);
});

test('urutan kategori deterministik: bawaan sesuai spesifikasi, kategori baru di akhir', async () => {
  const names = async () => sortCategories(await db.categories.toArray()).map((c) => c.name);
  assert.deepEqual(await names(), DEFAULT_CATEGORIES.map((c) => c.name));
  await createCategory({ name: 'Hobi', color: '#38bdf8', icon: 'Music' });
  assert.equal((await names()).at(-1), 'Hobi');
});

test('sortCategories: waktu dibuat lalu nama; tidak memutasi input', () => {
  const list = [{ name: 'B', createdAt: 2 }, { name: 'C', createdAt: 1 }, { name: 'A', createdAt: 2 }];
  assert.deepEqual(sortCategories(list).map((c) => c.name), ['C', 'A', 'B']);
  assert.deepEqual(list.map((c) => c.name), ['B', 'C', 'A']);
  assert.deepEqual(sortCategories([{ name: 'Z' }, { name: 'A' }]).map((c) => c.name), ['A', 'Z']); // tanpa createdAt
});
