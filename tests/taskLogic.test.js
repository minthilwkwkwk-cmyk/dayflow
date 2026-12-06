import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTaskInput, normalizeTaskInput } from '../src/utils/taskValidation.js';
import { filterInstances, sortInstances, DEFAULT_FILTERS } from '../src/utils/taskFilters.js';
import { describeRecurrence } from '../src/utils/recurrence.js';
import { formatDateID, greetingFor } from '../src/utils/format.js';

const CATS = ['c1', 'c2'];
const ok = { title: ' Membaca ', categoryId: 'c1', type: 'RECURRING', scheduledDate: '2026-11-30', scheduledTime: '', recurrence: { kind: 'weekdays', weekdays: [3, 1, 3] } };

test('input valid lolos; judul di-trim; weekdays unik & terurut; jam kosong = null', () => {
  assert.equal(validateTaskInput(ok, CATS).valid, true);
  const n = normalizeTaskInput(ok);
  assert.equal(n.title, 'Membaca');
  assert.deepEqual(n.recurrence, { kind: 'weekdays', weekdays: [1, 3] });
  assert.equal(n.scheduledTime, null);
});
test('validasi: judul, kategori, tanggal, jam, jadwal', () => {
  const bad = { ...ok, title: '  ', categoryId: 'x', scheduledDate: '2026-02-30', scheduledTime: '25:00', recurrence: { kind: 'weekdays', weekdays: [] } };
  const { valid, errors } = validateTaskInput(bad, CATS);
  assert.equal(valid, false);
  for (const k of ['title', 'categoryId', 'scheduledDate', 'scheduledTime', 'recurrence']) assert.ok(errors[k], k);
  assert.ok(validateTaskInput({ ...ok, title: 'x'.repeat(101) }, CATS).errors.title);
});
test('one-time mengabaikan recurrence dari form; custom interval jadi angka', () => {
  const one = normalizeTaskInput({ ...ok, type: 'ONE_TIME', recurrence: { kind: 'weekdays', weekdays: [1] } });
  assert.deepEqual(one.recurrence, { kind: 'none' });
  assert.equal(validateTaskInput({ ...ok, type: 'ONE_TIME', recurrence: { kind: 'none' } }, CATS).valid, true);
  assert.deepEqual(normalizeTaskInput({ ...ok, recurrence: { kind: 'custom', interval: '3' } }).recurrence, { kind: 'custom', interval: 3 });
  assert.ok(validateTaskInput({ ...ok, recurrence: { kind: 'custom', interval: 1.5 } }, CATS).errors.recurrence);
});
test('describeRecurrence', () => {
  assert.equal(describeRecurrence({ type: 'ONE_TIME' }), 'Sekali');
  assert.equal(describeRecurrence({ type: 'RECURRING', recurrence: { kind: 'daily' } }), 'Setiap hari');
  assert.equal(describeRecurrence({ type: 'RECURRING', recurrence: { kind: 'weekdays', weekdays: [0, 1, 6] } }), 'Sen, Sab, Min');
  assert.equal(describeRecurrence({ type: 'RECURRING', recurrence: { kind: 'custom', interval: 3 } }), 'Setiap 3 hari');
});

const inst = (o) => ({ id: o.t, taskId: o.t, title: o.t, categoryId: 'c1', priority: 'medium', completed: false, scheduledTime: null, ...o });
test('filter instance: kategori, status, pencarian (tanpa filter prioritas)', () => {
  assert.deepEqual(Object.keys(DEFAULT_FILTERS), ['categoryId', 'status', 'search']);
  const list = [inst({ t: 'Baca', completed: true }), inst({ t: 'Lari', categoryId: 'c2', priority: 'high' }), inst({ t: 'Bayar listrik' })];
  assert.equal(filterInstances(list, { ...DEFAULT_FILTERS, status: 'done' }).length, 1);
  assert.equal(filterInstances(list, { ...DEFAULT_FILTERS, status: 'pending' }).length, 2);
  assert.deepEqual(filterInstances(list, { ...DEFAULT_FILTERS, categoryId: 'c2' }).map((i) => i.title), ['Lari']);
  assert.equal(filterInstances(list, { ...DEFAULT_FILTERS, priority: 'high' }).length, 3); // filter lama diabaikan, bukan menyaring
  assert.deepEqual(filterInstances(list, { ...DEFAULT_FILTERS, search: '  LISTRIK ' }).map((i) => i.title), ['Bayar listrik']);
});
test('sortInstances: belum selesai dulu, lalu jam, lalu judul; tidak memutasi input', () => {
  const list = [inst({ t: 'd', completed: true }), inst({ t: 'c' }), inst({ t: 'b', scheduledTime: '09:00' }), inst({ t: 'a', scheduledTime: '07:00' }), inst({ t: 'e' })];
  const copy = [...list];
  assert.deepEqual(sortInstances(list).map((i) => i.title), ['a', 'b', 'c', 'e', 'd']);
  assert.deepEqual(list, copy);
});
test('data lama berprioritas TIDAK lagi memengaruhi urutan (tidak ada keunggulan tersembunyi)', () => {
  const list = [inst({ t: 'z', priority: 'high' }), inst({ t: 'a', priority: 'low' }), inst({ t: 'm', priority: 'medium' })];
  assert.deepEqual(sortInstances(list).map((i) => i.title), ['a', 'm', 'z']);
});
test('kolom lama (prioritas, deskripsi) pada input diabaikan: tetap valid dan tidak ikut disimpan', () => {
  const legacy = { ...ok, priority: 'urgent', description: 'x'.repeat(900) };           // dulu tidak valid
  assert.equal(validateTaskInput(legacy, CATS).valid, true);
  const n = normalizeTaskInput(legacy);
  assert.ok(!('priority' in n) && !('description' in n), Object.keys(n).join());
  assert.deepEqual(Object.keys(n).sort(), ['categoryId', 'recurrence', 'scheduledDate', 'scheduledTime', 'title', 'type']);
});
test('format tanggal & sapaan', () => {
  const s = formatDateID('2026-11-29');
  assert.ok(s.includes('2026') && s.includes('November') && s.includes('29'), s);
  assert.equal(greetingFor(5), 'Selamat pagi');
  assert.equal(greetingFor(12), 'Selamat siang');
  assert.equal(greetingFor(16), 'Selamat sore');
  assert.equal(greetingFor(20), 'Selamat malam');
  assert.equal(greetingFor(2), 'Selamat malam');
});
