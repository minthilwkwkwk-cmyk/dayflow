import { Flame } from 'lucide-react';

export default function StreakList({ items }) {
  if (items.length === 0) return <p className="text-sm text-muted">Belum ada rutinitas. Buat tugas berjenis rutin untuk melacak streak.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((s) => (
        <li key={s.taskId} className="flex items-center gap-3 rounded-xl bg-raised px-3 py-2">
          <Flame size={18} className={s.current > 0 ? 'text-warn' : 'text-muted'} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{s.title}</p>
            <p className="text-xs text-muted">{s.completed}/{s.scheduled} hari terjadwal selesai</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-semibold tabular-nums">{s.current} hari</p>
            <p className="text-muted tabular-nums">terbaik {s.longest}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
