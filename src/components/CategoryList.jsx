import { Pencil, Plus, Trash2 } from 'lucide-react';
import { CategoryChip } from './Badges.jsx';

export default function CategoryList({ categories, usage, onAdd, onEdit, onDelete }) {
  const onlyOne = categories.length <= 1;
  return (
    <section className="card" aria-labelledby="set-categories">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="set-categories" className="font-semibold">Kategori</h2>
        <button type="button" className="btn-ghost" onClick={onAdd}><Plus size={16} aria-hidden /> Tambah</button>
      </div>
      <ul className="flex flex-col gap-2">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-1 rounded-xl bg-raised py-1 pl-3 pr-1">
            <div className="min-w-0 flex-1 text-sm">
              <CategoryChip name={c.name} color={c.color} icon={c.icon} />
              <span className="ml-2 text-xs text-muted">{usage.get(c.id) ?? 0} tugas</span>
            </div>
            <button type="button" onClick={() => onEdit(c)} aria-label={`Edit kategori: ${c.name}`} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface">
              <Pencil size={16} aria-hidden />
            </button>
            <button type="button" onClick={() => onDelete(c)} disabled={onlyOne} aria-label={`Hapus kategori: ${c.name}`}
              title={onlyOne ? 'Minimal harus ada satu kategori' : undefined}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface hover:text-danger disabled:opacity-40">
              <Trash2 size={16} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
