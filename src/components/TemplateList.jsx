import { Pencil, Trash2 } from 'lucide-react';
import { CategoryChip, PriorityBadge } from './Badges.jsx';
import { describeRecurrence } from '../utils/recurrence.js';

export default function TemplateList({ tasks, categories, onEdit, onDelete }) {
  const cat = new Map(categories.map((c) => [c.id, c]));
  return (
    <ul className="flex flex-col gap-2">
      {tasks.map((t) => (
        <li key={t.id} className="flex items-center gap-1 rounded-xl border border-line bg-surface py-2 pl-4 pr-1">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{t.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <CategoryChip name={cat.get(t.categoryId)?.name ?? 'Tanpa kategori'} color={cat.get(t.categoryId)?.color} icon={cat.get(t.categoryId)?.icon} />
              <PriorityBadge priority={t.priority} />
              <span>{describeRecurrence(t)}</span>
              {t.scheduledTime && <span>{t.scheduledTime}</span>}
            </div>
          </div>
          <button type="button" onClick={() => onEdit(t)} aria-label={`Edit tugas: ${t.title}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-raised">
            <Pencil size={16} aria-hidden />
          </button>
          <button type="button" onClick={() => onDelete(t)} aria-label={`Hapus tugas: ${t.title}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-raised hover:text-danger">
            <Trash2 size={16} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
