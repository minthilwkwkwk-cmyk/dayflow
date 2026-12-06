import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import Modal from './Modal.jsx';
import { DEFAULT_FILTERS, describeFilters } from '../utils/taskFilters.js';

const select = 'min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm';

/**
 * Satu baris: kolom cari + tombol Filter. Kategori dan status ada di lembar Filter. Filter yang aktif tetap terlihat
 * (angka pada tombol dan chip yang bisa dihapus), supaya tugas tidak tampak hilang karena filter yang terlupa.
 */
export default function FilterBar({ filters, onChange, categories }) {
  const [open, setOpen] = useState(false);
  const active = describeFilters(filters, categories);
  const reset = () => onChange({ categoryId: DEFAULT_FILTERS.categoryId, status: DEFAULT_FILTERS.status });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={filters.search} onChange={(e) => onChange({ search: e.target.value })}
            placeholder="Cari tugas" aria-label="Cari tugas" className="min-h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm" />
        </label>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={active.length ? `Filter (${active.length} aktif)` : 'Filter'}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface hover:bg-raised">
          <SlidersHorizontal size={18} aria-hidden />
          {active.length > 0 && (
            <span aria-hidden className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-white">{active.length}</span>
          )}
        </button>
      </div>

      {active.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Filter aktif">
          {active.map((a) => (
            <li key={a.key}>
              <button type="button" onClick={() => onChange({ [a.key]: DEFAULT_FILTERS[a.key] })} aria-label={`Hapus filter: ${a.label}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent/15 px-3 text-xs font-medium text-accent">
                {a.label} <X size={12} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <Modal title="Filter" onClose={() => setOpen(false)}>
          <div className="flex flex-col gap-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Kategori</span>
              <select aria-label="Filter kategori" value={filters.categoryId} onChange={(e) => onChange({ categoryId: e.target.value })} className={select}>
                <option value="all">Semua kategori</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Status</span>
              <select aria-label="Filter status" value={filters.status} onChange={(e) => onChange({ status: e.target.value })} className={select}>
                <option value="all">Semua status</option>
                <option value="pending">Belum selesai</option>
                <option value="done">Selesai</option>
                <option value="skipped">Dilewati</option>
              </select>
            </label>
            <div className="flex justify-between gap-2">
              <button type="button" className="btn-ghost" onClick={reset} disabled={active.length === 0}>Reset filter</button>
              <button type="button" className="btn-primary" onClick={() => setOpen(false)}>Selesai</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
