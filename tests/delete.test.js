// Gestur geser, pesan hapus, dan hapus yang bisa dibatalkan (layanan diuji terhadap Dexie).
import 'fake-indexeddb/auto';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { seedIfNeeded } from '../src/db/seed.js';
import { toggleInstance } from '../src/services/instanceService.js';
import { createTask, deleteTask, undoDeleteTask } from '../src/services/taskService.js';
import { deleteCategory } from '../src/services/categoryService.js';
import { SWIPE_WIDTH, isHorizontalIntent, isVerticalIntent, swipeOffset, swipeSettles } from '../src/utils/swipe.js';
import { deleteMessage } from '../src/utils/deleteMessage.js';

// ---------- gestur ----------
test('swipeOffset: mengikuti jari, dibatasi 0 s/d -lebar, dari keadaan tertutup maupun terbuka', () => {
  assert.equal(swipeOffset(false, -30), -30);
  assert.equal(swipeOffset(false, -500), -SWIPE_WIDTH);   // tidak lewat lebar panel
  assert.equal(swipeOffset(false, 40), 0);                // tidak bisa digeser ke kanan saat tertutup
  assert.equal(swipeOffset(true, 0), -SWIPE_WIDTH);
  assert.equal(swipeOffset(true, 30), -SWIPE_WIDTH + 30); // menutup dengan geser ke kanan
  assert.equal(swipeOffset(true, 500), 0);
});
test('swipeSettles: terbuka hanya bila melewati separuh lebar', () => {
  assert.equal(swipeSettles(-SWIPE_WIDTH / 2 - 1), true);
  assert.equal(swipeSettles(-SWIPE_WIDTH / 2), false);
  assert.equal(swipeSettles(0), false);
  assert.equal(swipeSettles(-SWIPE_WIDTH), true);
});
test('arah gestur: horizontal vs vertikal (menggulir daftar tidak boleh membuka baris)', () => {
  assert.equal(isHorizontalIntent(-20, 3), true);
  assert.equal(isHorizontalIntent(-5, 0), false);   // belum melewati ambang
  assert.equal(isHorizontalIntent(-20, 30), false); // dominan vertikal
  assert.equal(isVerticalIntent(2, 25), true);
  assert.equal(isVerticalIntent(-20, 3), false);
  assert.equal(isVerticalIntent(3, 3), false);
});

// ---------- pesan ----------
const task = (type) => ({ title: 'Lari', type });
const inst = (date, completed = false) => ({ date, completed });
test('deleteMessage: jujur soal apa yang tetap tersimpan', () => {
  const today = '2026-11-25';
  assert.equal(deleteMessage(task('ONE_TIME'), inst(today), today), '"Lari" dihapus.');
  assert.match(deleteMessage(task('RECURRING'), inst(today), today), /dari hari ini dan seterusnya.*Riwayat tetap tersimpan/);
  assert.match(deleteMessage(task('RECURRING'), inst('2026-11-20'), today), /Catatan tanggal ini tetap tersimpan sebagai riwayat/); // baris lampau tetap terlihat
  assert.match(deleteMessage(task('ONE_TIME'), inst(today, true), today), /Catatan tanggal ini tetap tersimpan/);                   // sudah selesai = riwayat
});

// ---------- hapus + batalkan ----------
const TODAY = '2026-11-25';
let work;
beforeEach(async () => {
  await Promise.all([db.tasks.clear(), db.taskInstances.clear(), db.categories.clear(), db.settings.clear(), db.appMeta.clear()]);
  await seedIfNeeded();
  work = (await db.categories.toArray()).find((c) => c.name === 'Work');
});
const input = (o = {}) => ({ title: 'Lari', description: '', categoryId: work.id, priority: 'high', type: 'RECURRING', scheduledDate: '2026-11-23', scheduledTime: '', recurrence: { kind: 'daily' }, ...o });
const byDate = (list) => [...list].sort((a, b) => a.date.localeCompare(b.date));
const instancesOf = async (id) => byDate(await db.taskInstances.where('taskId').equals(id).toArray());

test('deleteTask mengembalikan snapshot; riwayat dan yang selesai tetap, jadwal mendatang hilang', async () => {
  const t = await createTask(input(), '2026-11-23');
  const done = (await instancesOf(t.id)).find((i) => i.date === TODAY);
  await toggleInstance(done.id);
  const before = await instancesOf(t.id);
  const snap = await deleteTask(t.id, TODAY);
  assert.equal(snap.task.id, t.id);
  assert.equal(await db.tasks.get(t.id), undefined);
  const expectedPurged = before.filter((i) => i.date >= TODAY && !i.completed);
  assert.deepEqual(byDate(snap.purged), expectedPurged);
  assert.deepEqual((await instancesOf(t.id)).map((i) => i.date), before.filter((i) => !expectedPurged.includes(i)).map((i) => i.date));
});

test('undoDeleteTask mengembalikan tugas dan jadwal persis semula (id, status), tanpa duplikat', async () => {
  const t = await createTask(input(), '2026-11-23');
  const before = await instancesOf(t.id);
  const snap = await deleteTask(t.id, TODAY);
  await undoDeleteTask(snap);
  assert.deepEqual(await db.tasks.get(t.id), t);
  assert.deepEqual(await instancesOf(t.id), before);
  await undoDeleteTask(snap); // dua kali: aman
  assert.deepEqual(await instancesOf(t.id), before);
  assert.equal(await db.tasks.count(), 1);
});

test('hapus tugas satu kali lalu batalkan: instance-nya kembali', async () => {
  const t = await createTask(input({ type: 'ONE_TIME', recurrence: { kind: 'none' }, scheduledDate: TODAY }), TODAY);
  const snap = await deleteTask(t.id, TODAY);
  assert.equal((await instancesOf(t.id)).length, 0);
  await undoDeleteTask(snap);
  assert.equal((await instancesOf(t.id)).length, 1);
});

test('hapus tugas yang sudah tidak ada: tidak melempar, snapshot kosong, dan undo-nya tidak berbuat apa-apa', async () => {
  const snap = await deleteTask('tidak-ada', TODAY);
  assert.equal(snap.task, undefined);
  await undoDeleteTask(snap);
  assert.equal(await db.tasks.count(), 0);
});

test('undo ditolak bila kategori tugas sudah dihapus; tidak ada yang ditulis', async () => {
  const t = await createTask(input(), '2026-11-23');
  const other = (await db.categories.toArray()).find((c) => c.name === 'Personal');
  const snap = await deleteTask(t.id, TODAY);
  await deleteCategory(work.id, null, TODAY); // tidak dipakai tugas lagi, jadi boleh
  await assert.rejects(undoDeleteTask(snap), /Kategori tugas ini sudah dihapus/);
  assert.equal(await db.tasks.get(t.id), undefined);
  assert.ok(other);
});
