import { Check, Pencil, RotateCcw, SkipForward } from 'lucide-react';
import { CategoryChip, PriorityBadge } from './Badges.jsx';
import SwipeableRow from './SwipeableRow.jsx';

/** Satu baris checklist (task instance). Nama kategori memakai snapshot; warna dari kategori aktif. */
export default function TaskItem({ instance, category, onToggle, onEdit, onDelete, onRestore }) {
  const done = instance.completed;
  const skipped = Boolean(instance.skipped); // dilewati hanya untuk tanggal ini: bukan selesai, bukan gagal
  const lead = skipped ? (
    onRestore ? (
      <button type="button" onClick={() => onRestore(instance.id)} aria-label={`Pulihkan: ${instance.title}`}
        className="flex h-12 w-12 shrink-0 items-center justify-center text-muted hover:text-accent">
        <RotateCcw size={18} aria-hidden />
      </button>
    ) : (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center text-muted" aria-hidden><SkipForward size={18} /></span>
    )
  ) : (
      <button type="button" role="checkbox" aria-checked={done}
        aria-label={`${done ? 'Batalkan selesai' : 'Tandai selesai'}: ${instance.title}`}
        disabled={!onToggle} onClick={() => onToggle?.(instance.id)}
        className="flex h-12 w-12 shrink-0 items-center justify-center disabled:opacity-50">
        <span className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${done ? 'border-accent bg-accent text-white' : 'border-muted'}`}>
          {done && <Check size={16} strokeWidth={3} aria-hidden />}
        </span>
      </button>
  );
  const body = (
    <>
      {lead}
      <div className="min-w-0 flex-1 py-2">
        <p className={`truncate font-medium ${done || skipped ? 'text-muted line-through' : ''}`}>{instance.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <CategoryChip name={instance.categoryName} color={category?.color} icon={category?.icon} />
          <PriorityBadge priority={instance.priority} />
          {instance.scheduledTime && <span>{instance.scheduledTime}</span>}
          {skipped && <span className="font-medium">Dilewati</span>}
        </div>
      </div>
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label={`Edit tugas: ${instance.title}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-raised">
          <Pencil size={16} aria-hidden />
        </button>
      )}
    </>
  );
  if (onDelete) {
    return <SwipeableRow onDelete={onDelete} deleteLabel={`Hapus tugas: ${instance.title}`}>{body}</SwipeableRow>;
  }
  return <li className="flex items-center gap-1 rounded-xl border border-line bg-surface pr-1">{body}</li>;
}
