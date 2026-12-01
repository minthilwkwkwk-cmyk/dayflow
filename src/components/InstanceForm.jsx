import { useState } from 'react';
import Modal from './Modal.jsx';
import Segmented from './Segmented.jsx';
import { PRIORITIES } from '../utils/constants.js';
import { formatDateID } from '../utils/format.js';
import { updateInstanceOnce } from '../services/instanceService.js';
import { ValidationError } from '../services/errors.js';

const field = 'min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm';

/** Mengubah SATU tanggal saja dari sebuah rutinitas. Rutinitasnya sendiri tidak berubah. */
export default function InstanceForm({ instance, categories, today, onClose }) {
  const [f, setF] = useState({
    title: instance.title,
    categoryId: categories.some((c) => c.id === instance.categoryId) ? instance.categoryId : categories[0]?.id ?? '',
    priority: instance.priority,
    scheduledTime: instance.scheduledTime ?? '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateInstanceOnce(instance.id, f, today);
      onClose();
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.errors);
      else { console.error(err); setErrors({ instance: 'Gagal menyimpan. Coba lagi.' }); }
      setSaving(false);
    }
  }

  return (
    <Modal title="Ubah hanya tanggal ini" onClose={onClose}>
      <p className="mb-4 text-sm text-muted">Perubahan ini hanya berlaku untuk {formatDateID(instance.date)}. Hari lain tetap mengikuti jadwal rutinitas.</p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Judul</span>
          <input className={field} value={f.title} maxLength={100} onChange={(e) => setF({ ...f, title: e.target.value })} />
          {errors.title && <span role="alert" className="mt-1 block text-xs text-danger">{errors.title}</span>}
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Kategori</span>
            <select className={field} value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {errors.categoryId && <span role="alert" className="mt-1 block text-xs text-danger">{errors.categoryId}</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Jam (opsional)</span>
            <input type="time" className={field} value={f.scheduledTime} onChange={(e) => setF({ ...f, scheduledTime: e.target.value })} />
            {errors.scheduledTime && <span role="alert" className="mt-1 block text-xs text-danger">{errors.scheduledTime}</span>}
          </label>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Prioritas</span>
          <Segmented label="Prioritas" value={f.priority} onChange={(priority) => setF({ ...f, priority })}
            options={Object.entries(PRIORITIES).map(([id, p]) => [id, p.label])} />
        </div>
        {errors.instance && <p role="alert" className="text-sm text-danger">{errors.instance}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  );
}
