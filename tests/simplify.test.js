// Rute awal ke Tugas, dan prioritas/deskripsi dibuang dari data baru (data lama tetap aman).
import 'fake-indexeddb/auto';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../src/db/db.js';
import { seedIfNeeded } from '../src/db/seed.js';
import { createTask } from '../src/services/taskService.js';
import { syncInstances } from '../src/services/instanceService.js';
import { setSetting } from '../src/services/settingsService.js';
import { DEFAULT_ROUTE, ROUTES, parseRoute } from '../src/utils/route.js';

test('rute: aplikasi terbuka di Tugas; kosong atau tidak dikenal juga ke Tugas; rute valid dihormati', () => {
  assert.equal(DEFAULT_ROUTE, 'tasks');
  for (const h of ['', '#', '#/', undefined, null, '#/tidak-ada', '#/tasks?x=1', '#/TASKS']) assert.equal(parseRoute(h), 'tasks', String(h));
  for (const r of ['tasks', 'dashboard', 'calendar', 'statistics', 'settings']) assert.equal(parseRoute(`#/${r}`), r);
  assert.equal(parseRoute('#dashboard'), 'dashboard');             // tanpa garis miring juga diterima
  assert.deepEqual([...ROUTES].sort(), ['calendar', 'dashboard', 'settings', 'statistics', 'tasks']);
});

let work;
beforeEach(async () => {
  await Promise.all([db.tasks.clear(), db.taskInstances.clear(), db.categories.clear(), db.settings.clear(), db.appMeta.clear()]);
  await seedIfNeeded();
  work = (await db.categories.toArray()).find((c) => c.name === 'Work');
});

test('tugas baru tidak menyimpan prioritas/deskripsi, instance-nya juga tidak; input lama berkolom itu tetap diterima', async () => {
  const t = await createTask({ title: 'Cuci piring', categoryId: work.id, type: 'ONE_TIME', scheduledDate: '2026-11-25', scheduledTime: '', recurrence: { kind: 'none' },
    priority: 'urgent', description: 'x'.repeat(900) }, '2026-11-25');                          // kolom lama: dulu bisa membuat input tidak valid
  const stored = await db.tasks.get(t.id);
  assert.ok(!('priority' in stored) && !('description' in stored), Object.keys(stored).join());
  const [inst] = await db.taskInstances.where('taskId').equals(t.id).toArray();
  assert.ok(!('priority' in inst), Object.keys(inst).join());
});

test('tugas LAMA (berprioritas dan berdeskripsi) tetap berjalan: jadwal terbentuk, snapshot tanpa prioritas', async () => {
  const id = crypto.randomUUID();
  await db.tasks.add({ id, title: 'Rutin lama', description: 'catatan', categoryId: work.id, priority: 'high', type: 'RECURRING', scheduledDate: '2026-11-25',
    scheduledTime: null, recurrence: { kind: 'daily' }, isActive: true, createdAt: 1, updatedAt: 1 });
  await syncInstances('2026-11-25');
  const list = await db.taskInstances.where('taskId').equals(id).toArray();
  assert.ok(list.length >= 14);
  assert.ok(list.every((i) => !('priority' in i)));
});

test('kategori terakhir tersimpan di pengaturan dan ikut backup (dasar untuk "cukup ketik judul")', async () => {
  await setSetting('lastCategory', work.id);
  assert.equal((await db.settings.get('lastCategory')).value, work.id);
});

test('BUG: tugas sekali jalan untuk tanggal di luar cakrawala langsung punya instance (tidak menunggu sinkronisasi)', async () => {
  const far = '2027-02-15'; // jauh melewati hari ini + 14
  const t = await createTask({ title: 'Perpanjang SIM', categoryId: work.id, type: 'ONE_TIME', scheduledDate: far, scheduledTime: '', recurrence: { kind: 'none' } }, '2026-11-25');
  const list = await db.taskInstances.where('taskId').equals(t.id).toArray();
  assert.deepEqual(list.map((i) => i.date), [far]);
  await syncInstances('2026-11-25');                                                      // tidak membuat duplikat
  assert.equal((await db.taskInstances.where('taskId').equals(t.id).toArray()).length, 1);
});

test('mengubah tanggal tugas sekali jalan ke tanggal jauh membuat instance di tanggal baru dan membersihkan yang lama', async () => {
  const { updateTask } = await import('../src/services/taskService.js');
  const t = await createTask({ title: 'Servis', categoryId: work.id, type: 'ONE_TIME', scheduledDate: '2026-11-27', scheduledTime: '', recurrence: { kind: 'none' } }, '2026-11-25');
  await updateTask(t.id, { title: 'Servis', categoryId: work.id, type: 'ONE_TIME', scheduledDate: '2027-03-01', scheduledTime: '', recurrence: { kind: 'none' } }, '2026-11-25');
  assert.deepEqual((await db.taskInstances.where('taskId').equals(t.id).toArray()).map((i) => i.date), ['2027-03-01']);
});

test('tugas sekali jalan di masa lalu tetap membuat instance di tanggalnya (perilaku lama tidak berubah)', async () => {
  const t = await createTask({ title: 'Lupa kemarin', categoryId: work.id, type: 'ONE_TIME', scheduledDate: '2026-11-20', scheduledTime: '', recurrence: { kind: 'none' } }, '2026-11-25');
  assert.deepEqual((await db.taskInstances.where('taskId').equals(t.id).toArray()).map((i) => i.date), ['2026-11-20']);
});

test('describeFilters: hanya kategori dan status yang aktif; pencarian tidak dihitung; kategori terhapus tetap diberi nama', async () => {
  const { describeFilters, DEFAULT_FILTERS } = await import('../src/utils/taskFilters.js');
  const cats = [{ id: 'c1', name: 'Health' }];
  assert.deepEqual(describeFilters(DEFAULT_FILTERS, cats), []);
  assert.deepEqual(describeFilters({ ...DEFAULT_FILTERS, search: 'lari' }, cats), []);
  assert.deepEqual(describeFilters({ categoryId: 'c1', status: 'all', search: '' }, cats), [{ key: 'categoryId', label: 'Health' }]);
  assert.deepEqual(describeFilters({ categoryId: 'c1', status: 'skipped', search: '' }, cats).map((x) => x.label), ['Health', 'Dilewati']);
  assert.deepEqual(describeFilters({ categoryId: 'hilang', status: 'pending', search: '' }, cats).map((x) => x.label), ['Kategori terhapus', 'Belum selesai']);
});
