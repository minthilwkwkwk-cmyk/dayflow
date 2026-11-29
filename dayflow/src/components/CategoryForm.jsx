import { useState } from 'react';
import Modal from './Modal.jsx';
import CategoryIcon from './CategoryIcon.jsx';
import { CATEGORY_COLORS, CATEGORY_ICON_NAMES } from '../utils/constants.js';
import { createCategory, updateCategory } from '../services/categoryService.js';
import { ValidationError } from '../services/errors.js';

export default function CategoryForm({ category, today, onClose }) {
  const editing = Boolean(category);
  const [f, setF] = useState({ name: category?.name ?? '', color: category?.color ?? CATEGORY_COLORS[0], icon: category?.icon ?? CATEGORY_ICON_NAMES[0] });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (editing) await updateCategory(category.id, f, today);
      else await createCategory(f);
      onClose();
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.errors);
      else { console.error(err); setFormError('Kategori gagal disimpan. Coba lagi.'); }
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit kategori' : 'Tambah kategori'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Nama</span>
          <input className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm" value={f.name} maxLength={30} onChange={(e) => setF({ ...f, name: e.target.value })} />
          {errors.name && <span role="alert" className="mt-1 block text-xs text-danger">{errors.name}</span>}
        </label>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Warna</span>
          <div role="radiogroup" aria-label="Warna" className="grid grid-cols-8 gap-2">
            {CATEGORY_COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={f.color === c} aria-label={`Warna ${c}`} onClick={() => setF({ ...f, color: c })}
                className={`h-9 rounded-full border-2 ${f.color === c ? 'border-ink' : 'border-transparent'}`} style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Ikon</span>
          <div role="radiogroup" aria-label="Ikon" className="grid grid-cols-8 gap-2">
            {CATEGORY_ICON_NAMES.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={f.icon === n} aria-label={`Ikon ${n}`} onClick={() => setF({ ...f, icon: n })}
                className={`flex h-9 items-center justify-center rounded-lg ${f.icon === n ? 'bg-accent/20 ring-2 ring-accent' : 'bg-raised'}`}>
                <CategoryIcon name={n} color={f.color} size={16} />
              </button>
            ))}
          </div>
        </div>
        {editing && <p className="text-xs text-muted">Riwayat yang sudah tercatat tetap memakai nama lama; jadwal hari ini dan seterusnya memakai nama baru.</p>}
        {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  );
}
