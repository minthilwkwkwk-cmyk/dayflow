import { WEEKDAY_LABELS } from '../utils/constants.js';
import { dayStatus } from '../utils/calendar.js';
import { formatDateID } from '../utils/format.js';

const DOT = { complete: 'bg-accent', partial: 'bg-warn', missed: 'bg-danger', pending: 'bg-muted', upcoming: 'bg-muted/50' };
const STATUS_TEXT = { complete: 'semua selesai', partial: 'sebagian selesai', missed: 'belum ada yang selesai', pending: 'belum ada yang selesai', upcoming: 'terjadwal' };

export default function CalendarGrid({ weeks, weekStart, byDate, today, selected, onSelect }) {
  const heads = Array.from({ length: 7 }, (_, n) => WEEKDAY_LABELS[(weekStart + n) % 7]);
  return (
    <div role="group" aria-label="Kalender bulanan">
      <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-muted">
        {heads.map((h) => <div key={h} className="py-1">{h}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeks.flat().map(({ date, inMonth }) => {
          const sum = byDate.get(date);
          const status = dayStatus(sum, date, today);
          const showRate = status !== 'none' && status !== 'upcoming';
          const label = `${formatDateID(date)}${status === 'none' ? ', tidak ada tugas' : status === 'upcoming'
            ? `, ${sum.total} tugas terjadwal` : `, ${sum.completed} dari ${sum.total} selesai (${sum.rate}%), ${STATUS_TEXT[status]}`}`;
          return (
            <button key={date} type="button" onClick={() => onSelect(date)} aria-label={label}
              aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined}
              className={`flex min-h-14 flex-col items-center justify-start gap-0.5 rounded-xl border p-1 text-sm transition-colors md:min-h-20 ${
                date === selected ? 'border-accent bg-accent/15' : 'border-transparent hover:bg-raised'} ${inMonth ? '' : 'opacity-40'}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${date === today ? 'bg-accent text-white' : ''}`}>
                {Number(date.slice(8))}
              </span>
              {status !== 'none' && <span className={`h-1.5 w-1.5 rounded-full ${DOT[status]}`} aria-hidden />}
              {showRate && <span className="text-[10px] tabular-nums text-muted">{sum.rate}%</span>}
              {status === 'upcoming' && <span className="text-[10px] tabular-nums text-muted">{sum.total}</span>}
            </button>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted" aria-label="Keterangan">
        {[['complete', 'Selesai semua'], ['partial', 'Sebagian'], ['missed', 'Belum selesai'], ['upcoming', 'Terjadwal']].map(([k, t]) => (
          <li key={k} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${DOT[k]}`} aria-hidden />{t}</li>
        ))}
      </ul>
    </div>
  );
}
