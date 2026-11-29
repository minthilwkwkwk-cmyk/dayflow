import ProgressBar from './ProgressBar.jsx';
import { CategoryChip } from './Badges.jsx';

export default function CategoryPerformance({ items, categoryById, emptyText }) {
  if (items.length === 0) return <p className="text-sm text-muted">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((c) => (
        <li key={c.categoryId}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <CategoryChip name={categoryById.get(c.categoryId)?.name ?? c.name} color={categoryById.get(c.categoryId)?.color} icon={categoryById.get(c.categoryId)?.icon} />
            <span className="tabular-nums text-muted">{c.completed}/{c.total} · {c.rate}%</span>
          </div>
          <ProgressBar value={c.rate} label={`Progres kategori ${c.name}`} />
        </li>
      ))}
    </ul>
  );
}
