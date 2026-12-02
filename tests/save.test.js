import test from 'node:test';
import assert from 'node:assert/strict';
import { nextOccurrence } from '../src/utils/recurrence.js';
import { saveMessage, saveTarget } from '../src/utils/saveMessage.js';

const TODAY = '2026-11-25'; // Rabu
const rec = (recurrence, scheduledDate = '2026-11-01', o = {}) => ({ title: 'Olahraga', type: 'RECURRING', scheduledDate, recurrence, isActive: true, ...o });

test('nextOccurrence: harian = hari itu; hari terpilih = hari terpilih terdekat; kustom = kelipatan interval', () => {
  assert.equal(nextOccurrence(rec({ kind: 'daily' }), TODAY), TODAY);
  assert.equal(nextOccurrence(rec({ kind: 'weekdays', weekdays: [1, 3, 5] }, '2026-12-01'), '2026-12-01'), '2026-12-02'); // Selasa -> Rabu
  assert.equal(nextOccurrence(rec({ kind: 'weekdays', weekdays: [0] }), TODAY), '2026-11-29');                              // Minggu terdekat
  assert.equal(nextOccurrence(rec({ kind: 'custom', interval: 3 }, '2026-11-23'), TODAY), '2026-11-26');                    // 23, 26, 29
});
test('nextOccurrence: null bila tidak ada (satu kali di masa lalu, atau interval di luar cakrawala)', () => {
  assert.equal(nextOccurrence({ type: 'ONE_TIME', scheduledDate: '2026-11-01', isActive: true }, TODAY), null);
  assert.equal(nextOccurrence(rec({ kind: 'custom', interval: 5000 }, '2026-01-01'), TODAY), null);
});
test('saveTarget: sekali jalan = tanggalnya; rutin = kemunculan pertama mulai hari ini atau tanggal mulai (mana yang lebih akhir)', () => {
  assert.equal(saveTarget({ type: 'ONE_TIME', scheduledDate: '2026-12-20' }, TODAY), '2026-12-20');
  assert.equal(saveTarget({ type: 'ONE_TIME', scheduledDate: '2026-11-01' }, TODAY), '2026-11-01');            // lampau tetap menunjuk tanggalnya
  assert.equal(saveTarget(rec({ kind: 'daily' }, '2026-11-01'), TODAY), TODAY);                               // mulai lampau: hari ini
  assert.equal(saveTarget(rec({ kind: 'daily' }, '2026-12-10'), TODAY), '2026-12-10');                        // mulai nanti: tanggal mulai
});
test('saveMessage: tugas sekali jalan jauh hari menyebut tanggalnya', () => {
  const { text, target } = saveMessage({ title: 'Bayar pajak', type: 'ONE_TIME', scheduledDate: '2026-12-20' }, { created: true, today: TODAY });
  assert.equal(text, '"Bayar pajak" tersimpan untuk Minggu, 20 Desember 2026.'); assert.equal(target, '2026-12-20');
});
test('saveMessage: rutinitas menyebut jadwal dan kemunculan pertamanya (bukan tanggal mulai mentah)', () => {
  const t = rec({ kind: 'weekdays', weekdays: [1, 3, 5] }, '2026-12-01');                                       // mulai Selasa, tapi baru muncul Rabu
  const { text, target } = saveMessage(t, { created: true, today: TODAY });
  assert.equal(text, '"Olahraga" tersimpan: Sen, Rab, Jum, mulai Rabu, 2 Desember 2026.'); assert.equal(target, '2026-12-02');
  assert.equal(saveMessage(rec({ kind: 'daily' }), { created: true, today: TODAY }).text, '"Olahraga" tersimpan: Setiap hari, mulai Rabu, 25 November 2026.');
});
test('saveMessage: edit memakai kata "diperbarui"; tanpa kemunculan tidak menyebut "mulai"', () => {
  assert.match(saveMessage(rec({ kind: 'daily' }), { created: false, today: TODAY }).text, /diperbarui: Setiap hari, mulai/);
  const none = saveMessage(rec({ kind: 'custom', interval: 5000 }, '2026-01-01'), { created: true, today: TODAY });
  assert.equal(none.text, '"Olahraga" tersimpan: Setiap 5000 hari.'); assert.equal(none.target, null);
});
