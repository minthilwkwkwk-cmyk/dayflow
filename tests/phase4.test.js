import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeCell, formatLocalDateTime, instancesToCsv, toCsv } from '../src/utils/csv.js';
import { createBackup, migrateBackup, parseBackupText, validateBackup, backupFilename } from '../src/utils/backup.js';
import { canDeleteCategory, validateCategoryInput } from '../src/utils/categoryValidation.js';

// ---------- CSV ----------
test('escapeCell: kutip, koma, baris baru, dan penjaga rumus', () => {
  assert.equal(escapeCell('biasa'), 'biasa');
  assert.equal(escapeCell(null), '');
  assert.equal(escapeCell('a,b'), '"a,b"');
  assert.equal(escapeCell('dia berkata "hai"'), '"dia berkata ""hai"""');
  assert.equal(escapeCell('baris1\nbaris2'), '"baris1\nbaris2"');
  assert.equal(escapeCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(escapeCell('@cmd'), "'@cmd");
  assert.equal(escapeCell('-2+3'), "'-2+3");
  assert.equal(escapeCell('2026-11-25'), '2026-11-25');
  assert.equal(escapeCell(0), '0');
});
test('formatLocalDateTime memakai waktu lokal (tidak bergantung zona)', () => {
  assert.equal(formatLocalDateTime(new Date(2026, 10, 25, 9, 5).getTime()), '2026-11-25 09:05');
  assert.equal(formatLocalDateTime(null), '');
});
test('instancesToCsv: header, urutan, status, CRLF, dan karakter khusus', () => {
  const rows = [
    { taskId: 't2', date: '2026-11-25', title: 'Bayar, listrik', categoryName: 'Finance', priority: 'low', scheduledTime: null, completed: false, completedAt: null },
    { taskId: 't1', date: '2026-11-24', title: '=HACK()', categoryName: 'Work', priority: 'high', scheduledTime: '06:30', completed: true, completedAt: new Date(2026, 10, 24, 7, 0).getTime() },
  ];
  const lines = instancesToCsv(rows).split('\r\n');
  assert.equal(lines[0], 'Tanggal,Judul,Kategori,Jam,Status,Waktu selesai,ID tugas');
  assert.equal(lines[1], "2026-11-24,'=HACK(),Work,06:30,Selesai,2026-11-24 07:00,t1");
  assert.equal(lines[2], '2026-11-25,"Bayar, listrik",Finance,,Belum selesai,,t2');
  assert.equal(lines.length, 3);
  assert.equal(toCsv([], [{ header: 'A', value: () => 1 }]), 'A');
});

// ---------- Backup ----------
const goodData = () => ({
  tasks: [{ id: 't1', title: 'Lari', categoryId: 'c1', type: 'RECURRING', scheduledDate: '2026-11-23', scheduledTime: '06:30', recurrence: { kind: 'daily' }, isActive: true, createdAt: 1, updatedAt: 1 }],
  taskInstances: [{ id: 'i1', taskId: 't1', title: 'Lari', categoryId: 'c1', categoryName: 'Health', scheduledTime: '06:30', date: '2026-11-23', completed: true, completedAt: 123 }],
  categories: [{ id: 'c1', name: 'Health', color: '#fb7185', icon: 'HeartPulse', createdAt: 1 }],
  settings: [{ key: 'theme', value: 'light' }],
  appMeta: [{ key: 'generatedThrough', value: '2026-12-07' }],
});
const good = () => createBackup(goodData(), new Date('2026-11-25T03:00:00Z'));
const errs = (b) => validateBackup(b).errors.join(' | ');

test('backup valid: lolos, memuat versi skema, menghitung isi', () => {
  const b = good();
  assert.equal(b.app, 'dayflow'); assert.equal(b.schemaVersion, 1);
  const r = validateBackup(JSON.parse(JSON.stringify(b)));
  assert.equal(r.valid, true);
  assert.deepEqual(r.counts, { tasks: 1, taskInstances: 1, categories: 1, settings: 1, appMeta: 1 });
  assert.equal(backupFilename('2026-11-25'), 'dayflow-backup-2026-11-25.json');
});
test('backup ditolak: bukan JSON / bukan DayFlow / versi tak valid / versi lebih baru', () => {
  assert.match(parseBackupText('{rusak').errors[0], /bukan JSON/);
  assert.match(parseBackupText('[]').errors[0], /Bukan file backup DayFlow/);
  assert.match(errs({ ...good(), app: 'lain' }), /Bukan file backup/);
  assert.match(errs({ ...good(), schemaVersion: 'x' }), /Versi skema/);
  assert.match(errs({ ...good(), schemaVersion: 99 }), /versi DayFlow yang lebih baru/);
});
test('backup ditolak: store hilang atau bukan daftar', () => {
  const b = good(); delete b.data.tasks;
  assert.match(errs(b), /tasks/);
  const c = good(); c.data.appMeta = {};
  assert.match(errs(c), /appMeta/);
  assert.match(errs({ ...good(), data: null }), /Isi data/);
});
test('backup ditolak: duplikat id, duplikat (taskId, tanggal), kategori hilang', () => {
  let b = good(); b.data.tasks.push({ ...b.data.tasks[0] });
  assert.match(errs(b), /id ganda/);
  b = good(); b.data.taskInstances.push({ ...b.data.taskInstances[0], id: 'i2' });
  assert.match(errs(b), /instance ganda/);
  b = good(); b.data.tasks[0].categoryId = 'zzz';
  assert.match(errs(b), /kategori tidak ditemukan/);
  b = good(); b.data.categories = [];
  assert.match(errs(b), /minimal satu kategori/);
});
test('backup ditolak: field rusak pada task / instance / kategori', () => {
  let b = good(); b.data.tasks[0].scheduledDate = '2026-02-30'; b.data.tasks[0].isActive = 'ya';
  const m = errs(b); assert.match(m, /tanggal tidak valid/); assert.match(m, /isActive/);
  b = good(); b.data.tasks[0].recurrence = { kind: 'weekdays', weekdays: [] };
  assert.match(errs(b), /jadwal tidak valid/);
  b = good(); b.data.taskInstances[0].completed = 'true'; b.data.taskInstances[0].completedAt = 'kemarin';
  assert.match(errs(b), /completed harus/);
  b = good(); b.data.categories[0].name = '';
  assert.match(errs(b), /nama wajib/);
});
test('backup: daftar galat dibatasi 20 agar tidak membanjiri', () => {
  const b = good(); b.data.tasks = Array.from({ length: 50 }, (_, i) => ({ id: `t${i}`, title: '' }));
  assert.ok(validateBackup(b).errors.length <= 20);
});
test('migrateBackup: rantai migrasi versi lama -> baru; tanpa migrasi = galat', () => {
  const m = { 0: (b) => ({ ...b, schemaVersion: 1, data: { ...b.data, extra: true } }) };
  const out = migrateBackup({ schemaVersion: 0, data: {} }, m, 1);
  assert.equal(out.schemaVersion, 1); assert.equal(out.data.extra, true);
  assert.throws(() => migrateBackup({ schemaVersion: 0, data: {} }, {}, 1), /Tidak ada migrasi/);
  assert.throws(() => migrateBackup({ schemaVersion: 0 }, { 0: (b) => b }, 1), /tidak menaikkan/);
});

// ---------- Kategori ----------
const cats = [{ id: 'a', name: 'Work' }, { id: 'b', name: 'Health' }];
const okInput = { name: 'Hobi', color: '#38bdf8', icon: 'Music' };
test('validateCategoryInput: nama wajib, maks 30, unik tanpa peduli huruf; edit diri sendiri boleh', () => {
  assert.equal(validateCategoryInput(okInput, cats).valid, true);
  assert.ok(validateCategoryInput({ ...okInput, name: '  ' }, cats).errors.name);
  assert.ok(validateCategoryInput({ ...okInput, name: 'x'.repeat(31) }, cats).errors.name);
  assert.match(validateCategoryInput({ ...okInput, name: ' work ' }, cats).errors.name, /sudah dipakai/);
  assert.equal(validateCategoryInput({ ...okInput, name: 'WORK' }, cats, 'a').valid, true);
  assert.ok(validateCategoryInput({ ...okInput, color: 'merah' }, cats).errors.color);
  assert.ok(validateCategoryInput({ ...okInput, icon: 'Hacker' }, cats).errors.icon);
});
test('canDeleteCategory: tidak ada / terakhir ditolak; dipakai template dilaporkan', () => {
  const tasks = [{ categoryId: 'a' }, { categoryId: 'a' }];
  assert.equal(canDeleteCategory(cats, tasks, 'zzz').ok, false);
  assert.equal(canDeleteCategory([cats[0]], tasks, 'a').ok, false);
  assert.deepEqual(canDeleteCategory(cats, tasks, 'a'), { ok: true, usedBy: 2 });
  assert.deepEqual(canDeleteCategory(cats, tasks, 'b'), { ok: true, usedBy: 0 });
});

test('backup LAMA yang masih memuat prioritas/deskripsi tetap valid (kolomnya diabaikan); backup baru tanpa kolom itu juga valid', () => {
  const legacy = good();
  legacy.data.tasks[0].priority = 'high'; legacy.data.tasks[0].description = 'catatan lama';
  legacy.data.taskInstances[0].priority = 'urgent';                      // nilai yang dulu dianggap tidak valid
  const r = validateBackup(JSON.parse(JSON.stringify(legacy)));
  assert.equal(r.valid, true, r.errors.join('; '));
  assert.equal(r.backup.data.tasks[0].priority, 'high');                 // dibiarkan apa adanya, bukan dihapus
  assert.equal(validateBackup(good()).valid, true);
});
