import { CalendarOff, ChevronLeft, ChevronRight } from 'lucide-react';
import CalendarGrid from '../components/CalendarGrid.jsx';
import EmptyState from '../components/EmptyState.jsx';
import TaskItem from '../components/TaskItem.jsx';
import { addMonths, monthOf, monthStart } from '../utils/date.js';
import { calendarGrid, gridRange, projectFuture, summarizeByDate } from '../utils/calendar.js';
import { formatDateID } from '../utils/format.js';
import { sortInstances } from '../utils/taskFilters.js';

/** Tampilan murni. `instances` = instance nyata pada gridRange(ym, weekStart). */
export default function CalendarView({ ym, today, weekStart, instances, tasks, categories, selected, onSelect, onMonthChange, onToday, onToggle }) {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const { from, to } = gridRange(ym, weekStart);
  const all = projectFuture({ instances, tasks, categories: catById, from, to, today });
  const byDate = summarizeByDate(all);
  const sum = byDate.get(selected);
  const items = sortInstances(all.filter((i) => i.date === selected));
  const editable = selected <= today; // tanggal mendatang hanya dilihat, belum bisa dicentang

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold capitalize">{formatDateID(monthStart(ym), { month: 'long', year: 'numeric' })}</h1>
        <div className="flex items-center gap-1">
          {ym !== monthOf(today) && <button type="button" className="btn-ghost" onClick={onToday}>Hari ini</button>}
          <button type="button" className="btn-ghost w-11 px-0" aria-label="Bulan sebelumnya" onClick={() => onMonthChange(addMonths(ym, -1))}><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" className="btn-ghost w-11 px-0" aria-label="Bulan berikutnya" onClick={() => onMonthChange(addMonths(ym, 1))}><ChevronRight size={18} aria-hidden /></button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-5">
        <div className="card md:col-span-3">
          <CalendarGrid weeks={calendarGrid(ym, weekStart)} weekStart={weekStart} byDate={byDate} today={today} selected={selected} onSelect={onSelect} />
        </div>
        <section className="card md:col-span-2" aria-label="Detail tanggal">
          <h2 className="font-semibold">{formatDateID(selected)}</h2>
          <p className="mb-3 text-sm text-muted">
            {!sum ? 'Tidak ada tugas terjadwal.'
              : selected > today ? `${sum.total} tugas terjadwal`
              : `${sum.completed} dari ${sum.total} selesai (${sum.rate}%)`}
          </p>
          {items.length === 0 ? (
            <EmptyState icon={CalendarOff} title="Tidak ada aktivitas">Tidak ada tugas atau rutinitas pada tanggal ini.</EmptyState>
          ) : (
            <ul className="flex flex-col gap-2">
              {items.map((i) => (
                <TaskItem key={`${i.taskId}|${i.date}`} instance={i} category={catById.get(i.categoryId)}
                  onToggle={editable && !i.projected ? onToggle : undefined} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
