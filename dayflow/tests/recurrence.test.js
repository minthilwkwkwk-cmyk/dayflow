import test from 'node:test';
import assert from 'node:assert/strict';
import { isScheduledOn, validateRecurrence } from '../src/utils/recurrence.js';
import { planInstances, instanceKey } from '../src/utils/instancePlanner.js';

const readBook = {
  id: 't1', title: 'Membaca buku', categoryId: 'c1', priority: 'medium',
  type: 'RECURRING', scheduledDate: '2026-11-23', // Senin
  recurrence: { kind: 'weekdays', weekdays: [1, 2, 3, 4, 5, 6] }, isActive: true,
};
const oneTime = { id: 't2', title: 'Bayar pajak', categoryId: 'c1', priority: 'high', type: 'ONE_TIME', scheduledDate: '2026-11-25', recurrence: { kind: 'none' }, isActive: true };
const cats = new Map([['c1', { name: 'Personal' }]]);
let n = 0; const makeId = () => `id-${++n}`;

test('Senin-Sabtu: Minggu tidak terjadwal, sebelum tanggal mulai tidak terjadwal', () => {
  assert.equal(isScheduledOn(readBook, '2026-11-28'), true);  // Sabtu
  assert.equal(isScheduledOn(readBook, '2026-11-29'), false); // Minggu
  assert.equal(isScheduledOn(readBook, '2026-11-16'), false); // sebelum mulai
});
test('one-time hanya pada tanggalnya', () => {
  assert.equal(isScheduledOn(oneTime, '2026-11-25'), true);
  assert.equal(isScheduledOn(oneTime, '2026-11-26'), false);
});
test('custom interval 3 hari sejak tanggal mulai', () => {
  const t = { ...readBook, recurrence: { kind: 'custom', interval: 3 } };
  const hit = ['2026-11-23', '2026-11-26', '2026-11-29'];
  for (const d of hit) assert.equal(isScheduledOn(t, d), true, d);
  assert.equal(isScheduledOn(t, '2026-11-24'), false);
});
test('task nonaktif tidak menghasilkan jadwal', () => {
  assert.equal(isScheduledOn({ ...readBook, isActive: false }, '2026-11-24'), false);
});
test('validateRecurrence', () => {
  assert.ok(validateRecurrence('RECURRING', { kind: 'weekdays', weekdays: [] }));
  assert.ok(validateRecurrence('RECURRING', { kind: 'custom', interval: 0 }));
  assert.ok(validateRecurrence('RECURRING', { kind: 'none' }));
  assert.equal(validateRecurrence('RECURRING', { kind: 'daily' }), null);
  assert.equal(validateRecurrence('ONE_TIME', { kind: 'none' }), null);
});
test('planInstances: hanya hari terjadwal, dengan snapshot lengkap', () => {
  const plan = planInstances({ tasks: [readBook, oneTime], categories: cats, from: '2026-11-23', to: '2026-11-29', existingKeys: new Set(), makeId });
  assert.equal(plan.filter((i) => i.taskId === 't1').length, 6); // tanpa Minggu
  assert.equal(plan.filter((i) => i.taskId === 't2').length, 1);
  const first = plan[0];
  assert.deepEqual(
    { c: first.completed, at: first.completedAt, name: first.categoryName, date: first.date },
    { c: false, at: null, name: 'Personal', date: '2026-11-23' }
  );
});
test('planInstances idempotent: panggilan kedua dengan hasil tersimpan = kosong, tanpa duplikat', () => {
  const args = { tasks: [readBook, oneTime], categories: cats, from: '2026-11-23', to: '2026-11-29', makeId };
  const first = planInstances({ ...args, existingKeys: new Set() });
  const stored = new Set(first.map((i) => instanceKey(i.taskId, i.date)));
  assert.equal(planInstances({ ...args, existingKeys: stored }).length, 0);
  assert.equal(stored.size, first.length);
});
test('edit template tidak mengubah instance lama (yang sudah ada dilewati)', () => {
  const first = planInstances({ tasks: [readBook], categories: cats, from: '2026-11-23', to: '2026-11-24', existingKeys: new Set(), makeId });
  const stored = new Set(first.map((i) => instanceKey(i.taskId, i.date)));
  const renamed = { ...readBook, title: 'Judul baru' };
  const again = planInstances({ tasks: [renamed], categories: cats, from: '2026-11-23', to: '2026-11-25', existingKeys: stored, makeId });
  assert.deepEqual(again.map((i) => i.date), ['2026-11-25']); // hanya tanggal baru
  assert.equal(again[0].title, 'Judul baru');
  assert.equal(first[0].title, 'Membaca buku');
});
test('tanggal tanpa tugas tidak menghasilkan instance (bukan 0%)', () => {
  const plan = planInstances({ tasks: [readBook], categories: cats, from: '2026-11-29', to: '2026-11-29', existingKeys: new Set(), makeId });
  assert.equal(plan.length, 0);
});
