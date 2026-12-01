// "Hanya tanggal ini": lewati / ubah sekali untuk tugas rutin. Murni + layanan (Dexie via fake-indexeddb).
import 'fake-indexeddb/auto';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { seedIfNeeded } from '../src/db/seed.js';
import { syncInstances, toggleInstance, ensureInstancesForDate, skipInstance, unskipInstance, updateInstanceOnce } from '../src/services/instanceService.js';
import { createTask, updateTask, deleteTask, undoDeleteTask } from '../src/services/taskService.js';
import { ValidationError } from '../src/services/errors.js';
import { completionRate, summarize, categoryPerformance, currentStreak, longestStreak, streaksByTask, dailySeries } from '../src/utils/stats.js';
import { filterInstances, sortInstances, DEFAULT_FILTERS } from '../src/utils/taskFilters.js';
import { isRebuildable, shouldRebuild } from '../src/utils/instancePlanner.js';
import { rowActions } from '../src/utils/rowActions.js';
import { validateInstanceInput } from '../src/utils/taskValidation.js';
import { instancesToCsv } from '../src/utils/csv.js';
import { exportBackupJson, resetAllData, restoreBackup } from '../src/services/backupService.js';
import { parseBackupText } from '../src/utils/backup.js';

// ---------- murni ----------
const I = (taskId, date, completed, o = {}) => ({ id: `${taskId}${date}`, taskId, title: taskId, date, completed, categoryId: 'c1', categoryName: 'Work', priority: 'medium', ...o });

test('statistik: tugas dilewati tidak dihitung (bukan gagal); semua dilewati = null, bukan 0%', () => {
  const l = [I('a', 'd', true), I('b', 'd', false), I('c', 'd', false, { skipped: true })];
  assert.deepEqual(summarize(l), { total: 2, completed: 1, pending: 1, rate: 50 });
  assert.equal(completionRate(l), 50);
  assert.equal(completionRate([I('c', 'd', false, { skipped: true })]), null);
  assert.equal(summarize([I('c', 'd', false, { skipped: true })]).total, 0);
});
test('performa kategori: kategori yang semuanya dilewati tidak ikut tampil', () => {
  const r = categoryPerformance([I('a', 'd', true), I('b', 'd', false, { skipped: true, categoryId: 'c2', categoryName: 'Health' })]);
  assert.deepEqual(r.map((c) => c.name), ['Work']);
});
test('dailySeries: hari yang seluruhnya dilewati rate null', () => {
  const d = dailySeries([I('a', '2026-11-24', false, { skipped: true })], '2026-11-24', '2026-11-24');
  assert.equal(d[0].rate, null); assert.equal(d[0].total, 0);
});
test('streak: hari dilewati di tengah TIDAK memutus dan tidak menambah; yang tidak dilewati tetap memutus', () => {
  const t = '2026-11-28';
  const skipMid = [I('r', '2026-11-25', true), I('r', '2026-11-26', false, { skipped: true }), I('r', '2026-11-27', true), I('r', t, true)];
  assert.equal(currentStreak(skipMid, t), 3);
  assert.equal(longestStreak(skipMid, t), 3);
  const missMid = [I('r', '2026-11-25', true), I('r', '2026-11-26', false), I('r', '2026-11-27', true), I('r', t, true)];
  assert.equal(currentStreak(missMid, t), 2);                       // gagal sungguhan tetap memutus
  assert.equal(currentStreak([I('r', t, false, { skipped: true })], t), 0);
});
test('streaksByTask: hari dilewati tidak masuk hitungan terjadwal', () => {
  const l = [I('a', '2026-11-26', false, { skipped: true }), I('a', '2026-11-27', true)];
  const [r] = streaksByTask(l, '2026-11-28', [{ id: 'a', title: 'A', type: 'RECURRING' }]);
  assert.deepEqual([r.scheduled, r.completed, r.current], [1, 1, 1]);
});
test('filter & urutan: pending tidak mencakup dilewati; opsi dilewati; dilewati paling bawah', () => {
  const l = [I('done', 'd', true), I('todo', 'd', false), I('skip', 'd', false, { skipped: true })];
  const f = (status) => filterInstances(l, { ...DEFAULT_FILTERS, status }).map((i) => i.taskId);
  assert.deepEqual(f('pending'), ['todo']); assert.deepEqual(f('done'), ['done']); assert.deepEqual(f('skipped'), ['skip']); assert.equal(f('all').length, 3);
  assert.deepEqual(sortInstances(l).map((i) => i.taskId), ['todo', 'done', 'skip']);
});
test('CSV: status Dilewati', () => {
  const csv = instancesToCsv([I('a', '2026-11-25', false, { skipped: true, scheduledTime: null, completedAt: null, priority: 'low' })]);
  assert.match(csv, /,Rendah,,Dilewati,,/);
});
test('shouldRebuild: yang bertanda keputusan-per-hari selamat selama masih terjadwal; dibersihkan bila tak terjadwal lagi', () => {
  const today = '2026-11-25';
  const task = { id: 't', type: 'RECURRING', scheduledDate: '2026-11-01', recurrence: { kind: 'weekdays', weekdays: [1, 3] }, isActive: true }; // Sen, Rab
  const wed = '2026-11-25', thu = '2026-11-26';
  assert.equal(shouldRebuild(I('t', wed, false), task, today), true);                       // biasa: dibangun ulang
  assert.equal(shouldRebuild(I('t', wed, true), task, today), false);                       // selesai: riwayat
  assert.equal(shouldRebuild(I('t', '2026-11-24', false), task, today), false);             // lampau: riwayat
  assert.equal(shouldRebuild(I('t', wed, false, { skipped: true }), task, today), false);   // dilewati & masih terjadwal: dipertahankan
  assert.equal(shouldRebuild(I('t', wed, false, { overridden: true }), task, today), false);
  assert.equal(shouldRebuild(I('t', thu, false, { skipped: true }), task, today), true);    // Kamis tak terjadwal lagi: dibersihkan
  assert.equal(isRebuildable(I('t', wed, false, { skipped: true }), today), false);
});
test('rowActions: rutinitas vs sekali jalan, selesai, dilewati, lampau', () => {
  const today = '2026-11-25';
  const rec = { type: 'RECURRING' }, one = { type: 'ONE_TIME' };
  assert.deepEqual(rowActions(I('t', today, false), rec, today), { hasTemplate: true, canSkip: true, canRestore: false, canEditOnce: true });
  assert.equal(rowActions(I('t', today, false), one, today).canSkip, false);                // sekali jalan: tanpa pilihan
  assert.equal(rowActions(I('t', today, true), rec, today).canSkip, false);                 // selesai: batalkan centang dulu
  assert.deepEqual(rowActions(I('t', '2026-11-20', false), rec, today), { hasTemplate: true, canSkip: true, canRestore: false, canEditOnce: false }); // lampau: boleh dilewati, tak boleh ditulis ulang
  assert.equal(rowActions(I('t', today, false, { skipped: true }), rec, today).canRestore, true);
  assert.equal(rowActions(I('t', today, false), undefined, today).hasTemplate, false);
});
test('validateInstanceInput', () => {
  const ok = { title: ' Olahraga ', categoryId: 'c', priority: 'low', scheduledTime: '' };
  assert.equal(validateInstanceInput(ok, ['c']).valid, true);
  const bad = validateInstanceInput({ title: ' ', categoryId: 'x', priority: 'z', scheduledTime: '99:99' }, ['c']).errors;
  for (const k of ['title', 'categoryId', 'priority', 'scheduledTime']) assert.ok(bad[k], k);
});

// ---------- layanan ----------
const TODAY = '2026-11-25'; // Rabu
let work, personal;
beforeEach(async () => {
  await Promise.all([db.tasks.clear(), db.taskInstances.clear(), db.categories.clear(), db.settings.clear(), db.appMeta.clear()]);
  await seedIfNeeded();
  const cats = await db.categories.toArray();
  work = cats.find((c) => c.name === 'Work'); personal = cats.find((c) => c.name === 'Personal');
});
const input = (o = {}) => ({ title: 'Olahraga', description: '', categoryId: work.id, priority: 'high', type: 'RECURRING', scheduledDate: '2026-11-23', scheduledTime: '06:00', recurrence: { kind: 'daily' }, ...o });
const of = async (taskId) => (await db.taskInstances.where('taskId').equals(taskId).toArray()).sort((a, b) => a.date.localeCompare(b.date));
const on = async (taskId, date) => (await of(taskId)).find((i) => i.date === date);

test('lewati satu tanggal: hanya tanggal itu; hari lain tetap; instance tidak dibuat ulang', async () => {
  const t = await createTask(input({ scheduledDate: TODAY }), TODAY);
  await syncInstances(TODAY); // cakrawala sudah penuh: setelah ini jumlah instance harus stabil
  const target = await on(t.id, '2026-11-27');
  await skipInstance(target.id);
  assert.equal((await on(t.id, '2026-11-27')).skipped, true);
  assert.ok(!(await on(t.id, '2026-11-26')).skipped && !(await on(t.id, '2026-11-28')).skipped);
  const count = (await of(t.id)).length;
  await syncInstances(TODAY); await ensureInstancesForDate('2026-11-27', TODAY); await ensureInstancesForDate('2026-11-27', TODAY);
  assert.equal((await of(t.id)).length, count);            // tidak ada duplikat / tidak dihidupkan lagi
  assert.equal((await on(t.id, '2026-11-27')).skipped, true);
});
test('KEPUTUSAN PER-HARI SELAMAT dari edit rutinitas: dilewati tetap dilewati, hari lain ikut berubah', async () => {
  const t = await createTask(input(), '2026-11-23');
  await skipInstance((await on(t.id, '2026-11-27')).id);
  await updateTask(t.id, input({ title: 'Lari pagi', scheduledTime: '07:00' }), TODAY);
  const skipped = await on(t.id, '2026-11-27');
  assert.equal(skipped.skipped, true); assert.equal(skipped.title, 'Olahraga');   // tidak ditimpa
  const other = await on(t.id, '2026-11-28');
  assert.equal(other.title, 'Lari pagi'); assert.equal(other.scheduledTime, '07:00'); // yang lain ikut berubah
  assert.equal((await of(t.id)).filter((i) => i.date === '2026-11-27').length, 1);   // tidak ada duplikat
});
test('edit jadwal sehingga tanggal yang dilewati tidak lagi terjadwal: penanda itu ikut dibersihkan', async () => {
  const t = await createTask(input(), '2026-11-23');
  await skipInstance((await on(t.id, '2026-11-27')).id);                 // Jumat
  await updateTask(t.id, input({ recurrence: { kind: 'weekdays', weekdays: [1] } }), TODAY); // hanya Senin
  assert.equal(await on(t.id, '2026-11-27'), undefined);
});
test('unskip memulihkan; yang sudah selesai tidak bisa dilewati; toggle pada yang dilewati ditolak', async () => {
  const t = await createTask(input(), '2026-11-23');
  const i = await on(t.id, '2026-11-27');
  await skipInstance(i.id);
  assert.equal(await toggleInstance(i.id), null);                          // dilewati: tidak bisa dicentang
  assert.equal((await on(t.id, '2026-11-27')).completed, false);
  await unskipInstance(i.id);
  assert.equal((await on(t.id, '2026-11-27')).skipped, false);
  assert.equal(await toggleInstance(i.id), true);
  await assert.rejects(skipInstance(i.id), (e) => e instanceof ValidationError && /sudah selesai/.test(e.message));
  await assert.rejects(skipInstance('tidak-ada'), ValidationError);
});
test('melewati hari lampau yang terlewat mempertahankan streak (excuse retroaktif)', async () => {
  const t = await createTask(input({ scheduledDate: '2026-11-20' }), '2026-11-20'); // buat 20 Nov; instance 20 Nov..3 Des
  const all = await of(t.id);
  for (const d of ['2026-11-20', '2026-11-21', '2026-11-23', '2026-11-24']) await toggleInstance(all.find((x) => x.date === d).id); // 22 Nov terlewat
  assert.equal(currentStreak(await of(t.id), '2026-11-24'), 2);            // gagal pada 22 Nov memutus
  await skipInstance(all.find((x) => x.date === '2026-11-22').id);
  assert.equal(currentStreak(await of(t.id), '2026-11-24'), 4);            // setelah dilewati: tersambung
});
test('ubah hanya satu tanggal: hanya instance itu berubah, rutinitas utuh, dan selamat dari edit rutinitas', async () => {
  const t = await createTask(input(), '2026-11-23');
  const target = await on(t.id, '2026-11-27');
  await updateInstanceOnce(target.id, { title: ' Olahraga sore ', categoryId: personal.id, priority: 'low', scheduledTime: '18:00' }, TODAY);
  const changed = await on(t.id, '2026-11-27');
  assert.deepEqual([changed.title, changed.categoryName, changed.categoryId, changed.priority, changed.scheduledTime, changed.overridden], ['Olahraga sore', 'Personal', personal.id, 'low', '18:00', true]);
  assert.deepEqual(await db.tasks.get(t.id), t);                           // template tidak berubah
  assert.equal((await on(t.id, '2026-11-28')).title, 'Olahraga');          // hari lain tidak berubah
  await updateTask(t.id, input({ title: 'Lari pagi' }), TODAY);            // edit seluruh rutinitas
  assert.equal((await on(t.id, '2026-11-27')).title, 'Olahraga sore');     // perubahan sekali tetap
  assert.equal((await on(t.id, '2026-11-28')).title, 'Lari pagi');
});
test('ubah-sekali ditolak untuk yang selesai, dilewati, lampau, kategori/judul tidak valid; tak ada yang ditulis', async () => {
  const t = await createTask(input({ scheduledDate: '2026-11-20' }), '2026-11-20');
  const good = { title: 'X', categoryId: work.id, priority: 'low', scheduledTime: '' };
  const past = await on(t.id, '2026-11-22'), todayI = await on(t.id, TODAY), later = await on(t.id, '2026-11-27');
  await assert.rejects(updateInstanceOnce(past.id, good, TODAY), /hari ini atau mendatang/);
  await toggleInstance(todayI.id);
  await assert.rejects(updateInstanceOnce(todayI.id, good, TODAY), ValidationError);
  await skipInstance(later.id);
  await assert.rejects(updateInstanceOnce(later.id, good, TODAY), ValidationError);
  const open = await on(t.id, '2026-11-28');
  await assert.rejects(updateInstanceOnce(open.id, { ...good, title: ' ', categoryId: 'x' }, TODAY), (e) => { assert.ok(e instanceof ValidationError); assert.ok(e.errors.title); assert.ok(e.errors.categoryId); return true; });
  assert.equal((await on(t.id, '2026-11-28')).title, 'Olahraga');
  assert.ok(!(await on(t.id, '2026-11-28')).overridden);
});
test('hapus seluruh rutinitas membuang juga yang dilewati/diubah di masa depan; Batalkan mengembalikan lengkap dengan penandanya', async () => {
  const t = await createTask(input(), '2026-11-23');
  await skipInstance((await on(t.id, '2026-11-27')).id);
  await updateInstanceOnce((await on(t.id, '2026-11-28')).id, { title: 'Sekali', categoryId: work.id, priority: 'low', scheduledTime: '' }, TODAY);
  const before = await of(t.id);
  const snap = await deleteTask(t.id, TODAY);
  assert.deepEqual((await of(t.id)).map((i) => i.date), before.filter((i) => i.date < TODAY).map((i) => i.date));
  await undoDeleteTask(snap);
  assert.deepEqual(await of(t.id), before);                                // identik, termasuk skipped & overridden
});
test('backup -> reset -> restore mempertahankan penanda skipped dan overridden', async () => {
  const t = await createTask(input({ scheduledDate: TODAY }), TODAY);
  await syncInstances(TODAY); // keadaan stabil: restore juga menyinkronkan, jadi pembanding harus sudah sinkron
  await skipInstance((await on(t.id, '2026-11-27')).id);
  await updateInstanceOnce((await on(t.id, '2026-11-28')).id, { title: 'Sekali', categoryId: work.id, priority: 'low', scheduledTime: '' }, TODAY);
  const before = await of(t.id);
  const { content } = await exportBackupJson(new Date(2026, 10, 25));
  const parsed = parseBackupText(content);
  assert.equal(parsed.valid, true, parsed.errors.join('; '));
  await resetAllData(); await restoreBackup(parsed.backup, TODAY);
  assert.deepEqual(await of(t.id), before);
  const bad = JSON.parse(content); bad.data.taskInstances[0].skipped = 'ya';
  assert.match(parseBackupText(JSON.stringify(bad)).errors.join(' '), /skipped harus true\/false/);
});
