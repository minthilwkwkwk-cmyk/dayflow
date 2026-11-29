import { BarChart3 } from 'lucide-react';
import CategoryPerformance from '../components/CategoryPerformance.jsx';
import CompletionHistory from '../components/CompletionHistory.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Segmented from '../components/Segmented.jsx';
import StreakList from '../components/StreakList.jsx';
import { TrendChart } from '../components/LazyCharts.jsx';
import { addDays, monthOf, monthStart, startOfWeek } from '../utils/date.js';
import { WEEK_START } from '../utils/constants.js';
import { between, categoryPerformance, completionHistory, dailySeries, streaksByTask, summarize } from '../utils/stats.js';

export const RANGES = [[7, '7 hari'], [30, '30 hari'], [90, '90 hari']];

/** `instances` = semua instance sampai hari ini. Tanggal tanpa tugas tidak masuk perhitungan. */
export default function StatisticsView({ today, tasks, categories, instances, range, onRangeChange, weekStart = WEEK_START }) {
  if (instances.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Statistik</h1>
        <EmptyState icon={BarChart3} title="Belum ada data">Statistik muncul setelah ada tugas terjadwal. Buat tugas di halaman Tugas.</EmptyState>
      </div>
    );
  }
  const catById = new Map(categories.map((c) => [c.id, c]));
  const from = addDays(today, -(range - 1));
  const inRange = between(instances, from, today);
  const cards = [
    ['Hari ini', summarize(between(instances, today, today))],
    ['Minggu ini', summarize(between(instances, startOfWeek(today, weekStart), today))],
    ['Bulan ini', summarize(between(instances, monthStart(monthOf(today)), today))],
    [`${range} hari terakhir`, summarize(inRange)],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Statistik</h1>
        <div className="w-full max-w-xs"><Segmented label="Periode" value={range} onChange={onRangeChange} options={RANGES} /></div>
      </div>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Completion rate">
        {cards.map(([label, s]) => (
          <div key={label} className="card">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{s.rate === null ? '–' : `${s.rate}%`}</p>
            <p className="text-xs text-muted">{s.total === 0 ? 'Tidak ada tugas' : `${s.completed} dari ${s.total} tugas`}</p>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-2 font-semibold">Tren produktivitas</h2>
        <TrendChart data={dailySeries(inRange, from, today)} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">Performa kategori</h2>
          <CategoryPerformance items={categoryPerformance(inRange)} categoryById={catById} emptyText="Belum ada tugas pada periode ini." />
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold">Streak rutinitas</h2>
          <StreakList items={streaksByTask(instances, today, tasks)} />
        </section>
      </div>

      <section className="card">
        <h2 className="mb-3 font-semibold">Riwayat penyelesaian</h2>
        <CompletionHistory days={completionHistory(inRange, from, today)} />
      </section>
    </div>
  );
}
