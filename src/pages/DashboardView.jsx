import { Flame, ListChecks, Sprout } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { WeekChart } from '../components/LazyCharts.jsx';
import CategoryPerformance from '../components/CategoryPerformance.jsx';
import { addDays, startOfWeek } from '../utils/date.js';
import { formatDateID, greetingFor } from '../utils/format.js';
import { sortInstances } from '../utils/taskFilters.js';
import { bestCurrentStreak, bestDayOf, categoryPerformance, summarize, upTo, weeklySeries } from '../utils/stats.js';
import { WEEK_START } from '../utils/constants.js';

/** Tampilan murni: semua data datang lewat props (mudah diuji tanpa database). */
export default function DashboardView({ today, hour, tasks, categories, todayInstances, weekInstances, historyInstances, onToggle, onNavigate, weekStart: weekStartDay = WEEK_START }) {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const day = summarize(todayInstances);
  // Tugas terjadwal di hari yang belum terjadi belum "gagal": ringkasan minggu ini dihitung sampai hari ini.
  const weekToDate = upTo(weekInstances, today);
  const week = summarize(weekToDate);
  const weekStart = startOfWeek(today, weekStartDay);
  const series = weeklySeries(weekInstances, weekStart, today);
  const cats = categoryPerformance(weekToDate);
  const recurringIds = new Set(tasks.filter((t) => t.type === 'RECURRING').map((t) => t.id));
  const streak = bestCurrentStreak(historyInstances, today, recurringIds);
  const bestDay = bestDayOf(series);

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-2xl font-semibold">{greetingFor(hour)}</h1>
        <p className="text-sm text-muted">{formatDateID(today)}</p>
      </header>

      {tasks.length === 0 ? (
        <EmptyState icon={Sprout} title="Belum ada tugas">
          Buat tugas atau rutinitas pertama Anda. Dashboard akan terisi dari data yang Anda catat.
          <span className="mt-4 block">
            <button type="button" className="btn-primary" onClick={() => onNavigate('tasks')}>Buat tugas pertama</button>
          </span>
        </EmptyState>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-3" aria-label="Ringkasan hari ini">
            <div className="card md:col-span-2">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold">Progres hari ini</h2>
                <span className="text-2xl font-semibold tabular-nums">{day.rate === null ? '–' : `${day.rate}%`}</span>
              </div>
              <div className="mt-3"><ProgressBar value={day.rate} label="Progres tugas hari ini" /></div>
              <p className="mt-3 text-sm text-muted">
                {day.total === 0 ? (todayInstances.length > 0 ? 'Semua tugas hari ini dilewati.' : 'Tidak ada tugas terjadwal hari ini.') : `${day.completed} selesai · ${day.pending} belum selesai`}
              </p>
            </div>
            <div className="card flex items-center gap-3">
              <Flame size={28} className={streak ? 'text-warn' : 'text-muted'} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm text-muted">Streak rutinitas</p>
                {streak ? (
                  <>
                    <p className="font-semibold tabular-nums">{streak.streak} hari berturut-turut</p>
                    <p className="truncate text-xs text-muted">{streak.title}</p>
                  </>
                ) : <p className="text-sm">Selesaikan rutinitas hari ini untuk memulai.</p>}
              </div>
            </div>
          </section>

          <section className="card" aria-label="Tugas hari ini">
            <h2 className="mb-3 font-semibold">Tugas hari ini</h2>
            {todayInstances.length === 0 ? (
              <p className="py-4 text-sm text-muted">Tidak ada tugas terjadwal hari ini.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {sortInstances(todayInstances).map((i) => (
                  <TaskItem key={i.id} instance={i} category={catById.get(i.categoryId)} onToggle={onToggle} />
                ))}
              </ul>
            )}
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="card">
              <h2 className="mb-2 font-semibold">Produktivitas minggu ini</h2>
              <WeekChart data={series} today={today} />
            </div>
            <div className="card">
              <h2 className="mb-3 font-semibold">Performa kategori</h2>
              <CategoryPerformance items={cats} categoryById={catById} emptyText="Belum ada tugas terjadwal minggu ini." />
            </div>
          </section>

          <section className="card" aria-label="Ringkasan mingguan">
            <h2 className="mb-1 flex items-center gap-2 font-semibold"><ListChecks size={18} aria-hidden /> Ringkasan minggu ini</h2>
            <p className="text-sm text-muted">
              {week.total === 0
                ? 'Belum ada tugas terjadwal minggu ini sampai hari ini.'
                : `${week.completed} dari ${week.total} tugas selesai (${week.rate}%).${bestDay ? ` Hari terbaik: ${bestDay.label} (${bestDay.rate}%).` : ''}`}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
