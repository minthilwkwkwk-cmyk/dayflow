import { Search } from 'lucide-react';
import { PRIORITIES } from '../utils/constants.js';

const field = 'min-h-11 rounded-xl border border-line bg-surface px-3 text-sm';

export default function FilterBar({ filters, onChange, categories, showStatus = false }) {
  return (
    <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
      <label className="relative col-span-2 md:min-w-56 md:flex-1">
        <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input type="search" value={filters.search} onChange={(e) => onChange({ search: e.target.value })}
          placeholder="Cari tugas" aria-label="Cari tugas" className={`${field} w-full pl-9`} />
      </label>
      <select aria-label="Filter kategori" value={filters.categoryId} onChange={(e) => onChange({ categoryId: e.target.value })} className={field}>
        <option value="all">Semua kategori</option>
        {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select aria-label="Filter prioritas" value={filters.priority} onChange={(e) => onChange({ priority: e.target.value })} className={field}>
        <option value="all">Semua prioritas</option>
        {Object.entries(PRIORITIES).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
      </select>
      {showStatus && (
        <select aria-label="Filter status" value={filters.status} onChange={(e) => onChange({ status: e.target.value })} className={field}>
          <option value="all">Semua status</option>
          <option value="pending">Belum selesai</option>
          <option value="done">Selesai</option>
          <option value="skipped">Dilewati</option>
        </select>
      )}
    </div>
  );
}
