import test from 'node:test';
import assert from 'node:assert/strict';
import { completionRate, summarize, weeklySeries, categoryPerformance, currentStreak, bestCurrentStreak } from '../src/utils/stats.js';
import { planInstances, isPurgeable } from '../src/utils/instancePlanner.js';

const I = (taskId, date, completed, extra = {}) => ({ taskId, title: taskId, date, completed, categoryId: 'c1', categoryName: 'Work', ...extra });

test('completionRate: kosong = null (bukan 0%), pembulatan benar', () => {
  assert.equal(completionRate([]), null);
  assert.equal(completionRate([I('a', 'd', true), I('b', 'd', false), I('c', 'd', false)]), 33);
  assert.deepEqual(summarize([I('a', 'd', true), I('b', 'd', false)]), { total: 2, completed: 1, pending: 1, rate: 50 });
});
test('weeklySeries: 7 hari dari Senin, hari tanpa tugas rate null', () => {
  const s = weeklySeries([I('a', '2026-11-23', true), I('b', '2026-11-23', false), I('a', '2026-11-25', true)], '2026-11-23');
  assert.equal(s.length, 7);
  assert.deepEqual(s.map((d) => d.label), ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']);
  assert.equal(s[0].rate, 50);
  assert.equal(s[1].rate, null);
  assert.equal(s[2].rate, 100);
});
test('categoryPerformance mengelompokkan per kategori memakai snapshot nama', () => {
  const r = categoryPerformance([I('a', 'd', true), I('b', 'd', false), I('c', 'd', true, { categoryId: 'c2', categoryName: 'Health' })]);
  assert.deepEqual(r.map((c) => [c.name, c.total, c.rate]), [['Work', 2, 50], ['Health', 1, 100]]);
});
test('streak: berurutan selesai dihitung; satu gagal memutus', () => {
  const l = [I('r', '2026-11-24', true), I('r', '2026-11-25', true), I('r', '2026-11-26', false), I('r', '2026-11-27', true), I('r', '2026-11-28', true)];
  assert.equal(currentStreak(l, '2026-11-28'), 2);
});
test('streak: hari ini belum selesai tidak memutus; tanggal masa depan diabaikan', () => {
  const l = [I('r', '2026-11-27', true), I('r', '2026-11-28', true), I('r', '2026-11-29', false), I('r', '2026-11-30', true)];
  assert.equal(currentStreak(l, '2026-11-29'), 2);
});
test('streak: hari tanpa jadwal (tanpa instance) tidak memutus', () => {
  // Senin-Sabtu; Minggu 11-29 tidak punya instance
  const l = [I('r', '2026-11-27', true), I('r', '2026-11-28', true), I('r', '2026-11-30', true)];
  assert.equal(currentStreak(l, '2026-11-30'), 3);
});
test('bestCurrentStreak: hanya rutinitas yang diberikan; null bila semua nol', () => {
  const all = [I('r1', '2026-11-28', true), I('r1', '2026-11-29', true), I('r2', '2026-11-29', true), I('once', '2026-11-29', true)];
  const best = bestCurrentStreak(all, '2026-11-29', new Set(['r1', 'r2']));
  assert.deepEqual(best, { taskId: 'r1', title: 'r1', streak: 2 });
  assert.equal(bestCurrentStreak([I('r1', '2026-11-29', false)], '2026-11-29', new Set(['r1'])), null);
});
test('isPurgeable: hanya hari ini/mendatang yang belum selesai; riwayat aman', () => {
  const today = '2026-11-29';
  assert.equal(isPurgeable(I('t', '2026-11-28', false), today), false); // lampau, belum selesai = riwayat
  assert.equal(isPurgeable(I('t', '2026-11-29', true), today), false);  // selesai
  assert.equal(isPurgeable(I('t', '2026-11-29', false), today), true);
  assert.equal(isPurgeable(I('t', '2026-12-05', false), today), true);
});
test('snapshot instance menyimpan jam terjadwal', () => {
  const t = { id: 't', title: 'Lari', categoryId: 'c1', priority: 'high', type: 'ONE_TIME', scheduledDate: '2026-11-29', scheduledTime: '06:30', recurrence: { kind: 'none' }, isActive: true };
  const [x] = planInstances({ tasks: [t], categories: new Map([['c1', { name: 'Health' }]]), from: '2026-11-29', to: '2026-11-29', existingKeys: new Set(), makeId: () => 'id' });
  assert.equal(x.scheduledTime, '06:30');
});
