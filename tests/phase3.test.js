import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, monthEnd, monthOf, monthStart } from '../src/utils/date.js';
import { calendarGrid, dayStatus, gridRange, projectFuture, summarizeByDate } from '../src/utils/calendar.js';
import { between, completionHistory, dailySeries, longestStreak, streaksByTask, upTo, weeklySeries } from '../src/utils/stats.js';

const I = (taskId, date, completed, o = {}) => ({ id: `${taskId}${date}`, taskId, title: taskId, date, completed, categoryId: 'c1', categoryName: 'Work', ...o });

test('helper bulan: lintas tahun, kabisat, awal/akhir bulan', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2026-01', -1), '2025-12');
  assert.equal(addMonths('2026-03', 12), '2027-03');
  assert.equal(monthEnd('2028-02'), '2028-02-29');
  assert.equal(monthEnd('2026-02'), '2026-02-28');
  assert.equal(monthEnd('2026-11'), '2026-11-30');
  assert.equal(monthStart('2026-11'), '2026-11-01');
  assert.equal(monthOf('2026-11-29'), '2026-11');
});

test('grid November 2026: awal minggu Senin = 6 minggu (26 Okt - 6 Des); awal Minggu = 5 minggu', () => {
  const mon = calendarGrid('2026-11', 1);
  assert.equal(mon.length, 6);
  assert.ok(mon.every((w) => w.length === 7));
  assert.equal(mon[0][0].date, '2026-10-26');
  assert.equal(mon[0][0].inMonth, false);
  assert.equal(mon[0][6].date, '2026-11-01');
  assert.equal(mon[0][6].inMonth, true);
  assert.equal(mon[5][6].date, '2026-12-06');
  const sun = calendarGrid('2026-11', 0);
  assert.equal(sun.length, 5);
  assert.equal(sun[0][0].date, '2026-11-01');
  assert.equal(sun[4][6].date, '2026-12-05');
  assert.deepEqual(gridRange('2026-11', 1), { from: '2026-10-26', to: '2026-12-06' });
});

test('grid selalu memuat seluruh bulan tanpa lompatan tanggal (12 bulan, dua awal minggu)', () => {
  for (const ws of [0, 1]) for (let m = 0; m < 12; m++) {
    const ym = addMonths('2026-01', m);
    const flat = calendarGrid(ym, ws).flat();
    assert.equal(flat.filter((c) => c.inMonth).length, Number(monthEnd(ym).slice(8)), ym);
    for (let i = 1; i < flat.length; i++) assert.ok(flat[i].date > flat[i - 1].date);
  }
});

test('dayStatus: tanpa tugas = none (bukan 0%); status lain sesuai aturan', () => {
  const t = '2026-11-25';
  const S = (completed, total) => ({ completed, total });
  assert.equal(dayStatus(undefined, t, t), 'none');
  assert.equal(dayStatus(S(0, 0), t, t), 'none');
  assert.equal(dayStatus(S(0, 2), '2026-11-26', t), 'upcoming');
  assert.equal(dayStatus(S(2, 2), '2026-11-20', t), 'complete');
  assert.equal(dayStatus(S(1, 2), '2026-11-20', t), 'partial');
  assert.equal(dayStatus(S(0, 2), '2026-11-20', t), 'missed');
  assert.equal(dayStatus(S(0, 2), t, t), 'pending');
});

const task = { id: 'r', title: 'Baca', categoryId: 'c1', priority: 'low', type: 'RECURRING', scheduledDate: '2026-11-01', scheduledTime: null, recurrence: { kind: 'weekdays', weekdays: [1] }, isActive: true };
test('projectFuture: hanya setelah hari ini, tidak menduplikasi instance nyata, masa lalu tidak diproyeksikan', () => {
  const today = '2026-11-25';
  const real = [I('r', '2026-11-30', false)]; // Senin 30 Nov sudah punya instance nyata
  const out = projectFuture({ instances: real, tasks: [task], categories: new Map([['c1', { name: 'Work' }]]), from: '2026-10-26', to: '2026-12-13', today });
  const proj = out.filter((i) => i.projected);
  assert.deepEqual(proj.map((i) => i.date), ['2026-12-07']); // Senin 7 Des; 30 Nov sudah nyata; 14 Des di luar rentang
  assert.equal(proj[0].id, null);
  assert.ok(!out.some((i) => i.date <= today && i.projected), 'tidak ada proyeksi masa lalu/hari ini');
  assert.equal(out.filter((i) => i.date === '2026-11-30').length, 1);
  const past = projectFuture({ instances: [], tasks: [task], categories: new Map(), from: '2026-10-26', to: '2026-11-24', today });
  assert.deepEqual(past, []);
});

test('summarizeByDate hanya memuat tanggal yang punya tugas', () => {
  const m = summarizeByDate([I('a', '2026-11-20', true), I('b', '2026-11-20', false)]);
  assert.deepEqual([...m.keys()], ['2026-11-20']);
  assert.equal(m.get('2026-11-20').rate, 50);
});

test('PERBAIKAN: weeklySeries hari mendatang rate null (bukan 0%), upcoming true', () => {
  const list = [I('a', '2026-11-23', true), I('a', '2026-11-26', false), I('a', '2026-11-27', false)];
  const s = weeklySeries(list, '2026-11-23', '2026-11-25');
  assert.equal(s[0].rate, 100);
  assert.equal(s[1].rate, null); // hari lewat tanpa tugas
  assert.equal(s[3].rate, null); assert.equal(s[3].upcoming, true); assert.equal(s[3].total, 1);
  assert.equal(s[2].upcoming, false);
});

test('upTo & between', () => {
  const l = [I('a', '2026-11-24', true), I('a', '2026-11-25', true), I('a', '2026-11-26', false)];
  assert.equal(upTo(l, '2026-11-25').length, 2);
  assert.equal(between(l, '2026-11-25', '2026-11-26').length, 2);
});

test('longestStreak: run terpanjang, hari ini belum selesai tidak memutus/menghitung', () => {
  const l = [I('r', '2026-11-20', true), I('r', '2026-11-21', true), I('r', '2026-11-22', true), I('r', '2026-11-23', false), I('r', '2026-11-24', true), I('r', '2026-11-25', false)];
  assert.equal(longestStreak(l, '2026-11-25'), 3);
  assert.equal(longestStreak([], '2026-11-25'), 0);
});

test('streaksByTask: hanya RECURRING, urut current lalu longest; statistik terjadwal/selesai', () => {
  const tasks = [
    { id: 'a', title: 'A', type: 'RECURRING' }, { id: 'b', title: 'B', type: 'RECURRING' },
    { id: 'o', title: 'Sekali', type: 'ONE_TIME' }, { id: 'n', title: 'Baru', type: 'RECURRING' },
  ];
  const l = [I('a', '2026-11-24', true), I('a', '2026-11-25', true), I('b', '2026-11-23', true), I('b', '2026-11-24', true), I('b', '2026-11-25', false), I('o', '2026-11-25', true), I('a', '2026-11-26', false)];
  const r = streaksByTask(l, '2026-11-25', tasks);
  assert.deepEqual(r.map((x) => x.taskId), ['a', 'b', 'n']);
  assert.deepEqual([r[0].current, r[0].longest, r[0].scheduled, r[0].completed], [2, 2, 2, 2]);
  assert.deepEqual([r[1].current, r[1].longest], [2, 2]); // hari ini belum selesai, belum memutus
  assert.deepEqual([r[2].current, r[2].scheduled], [0, 0]);
});

test('dailySeries & completionHistory: hari tanpa tugas rate null dan tidak masuk riwayat', () => {
  const l = [I('a', '2026-11-23', true), I('b', '2026-11-23', false), I('a', '2026-11-25', true)];
  const d = dailySeries(l, '2026-11-23', '2026-11-25');
  assert.deepEqual(d.map((x) => x.rate), [50, null, 100]);
  assert.deepEqual(completionHistory(l, '2026-11-23', '2026-11-25').map((x) => x.date), ['2026-11-25', '2026-11-23']);
});

test('bestDayOf: abaikan hari tanpa tugas, hari mendatang (null), dan 0%; seri = yang paling awal', async () => {
  const { bestDayOf } = await import('../src/utils/stats.js');
  const day = (date, rate, total = 1, upcoming = false) => ({ date, label: date, rate, total, upcoming });
  assert.equal(bestDayOf([day('a', 0), day('b', null, 2, true), day('c', null, 0)]), null);   // tidak ada yang layak disebut terbaik
  assert.equal(bestDayOf([]), null);
  assert.equal(bestDayOf([day('a', 50), day('b', 100), day('c', 100), day('d', null, 1, true)]).date, 'b');
});
