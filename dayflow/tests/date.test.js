import test from 'node:test';
import assert from 'node:assert/strict';
import { toDateStr, addDays, diffDays, weekdayOf, dateRange, isValidDateStr, startOfWeek } from '../src/utils/date.js';

test('toDateStr memakai tanggal lokal, bukan UTC', () => {
  // 00:30 lokal tanggal 5 harus tetap "05", apa pun zona waktunya
  assert.equal(toDateStr(new Date(2026, 0, 5, 0, 30)), '2026-01-05');
  assert.equal(toDateStr(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});
test('addDays melewati batas bulan, tahun, dan kabisat', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
test('diffDays benar lintas bulan', () => {
  assert.equal(diffDays('2026-01-01', '2026-03-01'), 59);
  assert.equal(diffDays('2026-03-01', '2026-01-01'), -59);
});
test('weekdayOf: 2026-11-29 adalah Minggu', () => {
  assert.equal(weekdayOf('2026-11-29'), 0);
  assert.equal(weekdayOf('2026-11-30'), 1);
});
test('dateRange inklusif dan kosong bila terbalik', () => {
  assert.deepEqual(dateRange('2026-02-27', '2026-03-02'), ['2026-02-27', '2026-02-28', '2026-03-01', '2026-03-02']);
  assert.deepEqual(dateRange('2026-03-02', '2026-03-01'), []);
});
test('isValidDateStr menolak tanggal mustahil', () => {
  assert.equal(isValidDateStr('2026-02-30'), false);
  assert.equal(isValidDateStr('2026-2-3'), false);
  assert.equal(isValidDateStr('2026-02-28'), true);
});
test('startOfWeek mendukung awal minggu Senin dan Minggu', () => {
  assert.equal(startOfWeek('2026-11-29', 1), '2026-11-23'); // Minggu -> Senin sebelumnya
  assert.equal(startOfWeek('2026-11-29', 0), '2026-11-29');
});
