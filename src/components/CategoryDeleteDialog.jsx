import { useState } from 'react';
import Modal from './Modal.jsx';
import { deleteCategory } from '../services/categoryService.js';
import { ValidationError } from '../services/errors.js';

export default function CategoryDeleteDialog({ category, categories, usedBy, today, onClose }) {
  const others = categories.filter((c) => c.id !== category.id);
  const [reassignTo, setReassignTo] = useState(others[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    setBusy(true);
    setError('');
    try {
      await deleteCategory(category.id, usedBy > 0 ? reassignTo : null, today);
      onClose();
    } catch (err) {
      setError(err instanceof ValidationError ? err.message : 'Kategori gagal dihapus. Coba lagi.');
      if (!(err instanceof ValidationError)) console.error(err);
      setBusy(false);
    }
  }

  return (
    <Modal title="Hapus kategori?" onClose={onClose}>
      <p className="text-sm text-muted">
        Kategori <strong className="text-ink">{category.name}</strong> akan dihapus. Riwayat yang sudah tercatat tetap tersimpan dengan nama kategori ini.
      </p>
      {usedBy > 0 && (
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm font-medium">{usedBy} tugas memakai kategori ini. Pindahkan ke:</span>
          <select className="min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm" value={reassignTo} onChange={(e) => setReassignTo(e.target.value)}>
            {others.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>Batal</button>
        <button type="button" data-autofocus className="btn bg-danger text-white hover:brightness-110" onClick={run} disabled={busy}>
          {busy ? 'Menghapus…' : 'Hapus kategori'}
        </button>
      </div>
    </Modal>
  );
}
