import ProgressBar from './ProgressBar.jsx';
import { formatHistoryDate } from '../utils/format.js';

export default function CompletionHistory({ days }) {
  if (days.length === 0) return <p className="text-sm text-muted">Belum ada riwayat pada periode ini.</p>;
  return (
    <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1">
      {days.map((d) => (
        <li key={d.date} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
          <span className="text-muted">{formatHistoryDate(d.date)}</span>
          <ProgressBar value={d.rate} label={`Progres ${d.date}`} />
          <span className="w-16 text-right tabular-nums">{d.completed}/{d.total}</span>
        </li>
      ))}
    </ul>
  );
}
