import { useState } from 'react';
import Modal from './Modal.jsx';
import Segmented from './Segmented.jsx';
import { PRIORITIES, WEEKDAY_LABELS, WEEKDAY_ORDER } from '../utils/constants.js';
import { createTask, updateTask, ValidationError } from '../services/taskService.js';

const field = 'min-h-11 w-full rounded-xl border border-line bg-bg px-3 text-sm';

const Field = ({ label, error, children }) => (
  <label className="block">
    <span className="mb-1.5 block text-sm font-medium">{label}</span>
    {children}
    {error && <span role="alert" className="mt-1 block text-xs text-danger">{error}</span>}
  </label>
);

function initialState(task, categories, defaultDate) {
  if (task) {
    const r = task.recurrence ?? {};
    return {
      title: task.title, description: task.description ?? '', categoryId: task.categoryId, priority: task.priority,
      type: task.type, scheduledDate: task.scheduledDate, scheduledTime: task.scheduledTime ?? '',
      recurKind: r.kind && r.kind !== 'none' ? r.kind : 'daily', weekdays: r.weekdays ?? [], interval: r.interval ?? 2,
    };
  }
  return {
    title: '', description: '', categoryId: categories[0]?.id ?? '', priority: 'medium', type: 'ONE_TIME',
    scheduledDate: defaultDate, scheduledTime: '', recurKind: 'daily', weekdays: [], interval: 2,
  };
}

export default function TaskForm({ task, categories, today, defaultDate, onClose, onSaved }) {
  const editing = Boolean(task);
  const [f, setF] = useState(() => initialState(task, categories, defaultDate));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const recurring = f.type === 'RECURRING';

  const toggleDay = (d) => set({ weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const recurrence = !recurring ? { kind: 'none' }
      : f.recurKind === 'weekdays' ? { kind: 'weekdays', weekdays: f.weekdays }
      : f.recurKind === 'custom' ? { kind: 'custom', interval: Number(f.interval) }
      : { kind: 'daily' };
    const input = { ...f, recurrence };
    try {
      const saved = editing ? await updateTask(task.id, input, today) : await createTask(input, today);
      onSaved?.(saved, !editing);
      onClose();
    } catch (err) {
      if (err instanceof ValidationError) setErrors(err.errors);
      else { console.error(err); setFormError('Tugas gagal disimpan. Coba lagi.'); }
      setSaving(false);
    }
  }

  return (
    <Modal title={editing ? 'Edit tugas' : 'Tambah tugas'} onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label="Judul" error={errors.title}>
          <input className={field} value={f.title} maxLength={100} onChange={(e) => set({ title: e.target.value })} placeholder="Contoh: Membaca buku 20 menit" />
        </Field>
        <Field label="Deskripsi (opsional)" error={errors.description}>
          <textarea className={`${field} py-2`} rows={2} value={f.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori" error={errors.categoryId}>
            <select className={field} value={f.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <div>
            <span className="mb-1.5 block text-sm font-medium">Prioritas</span>
            <Segmented label="Prioritas" value={f.priority} onChange={(priority) => set({ priority })}
              options={Object.entries(PRIORITIES).map(([id, p]) => [id, p.label])} />
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-sm font-medium">Jenis</span>
          <Segmented label="Jenis tugas" value={f.type} onChange={(type) => set({ type })}
            options={[['ONE_TIME', 'Sekali'], ['RECURRING', 'Rutin berulang']]} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label={recurring ? 'Mulai tanggal' : 'Tanggal'} error={errors.scheduledDate}>
            <input type="date" className={field} value={f.scheduledDate} onChange={(e) => set({ scheduledDate: e.target.value })} />
          </Field>
          <Field label="Jam (opsional)" error={errors.scheduledTime}>
            <input type="time" className={field} value={f.scheduledTime} onChange={(e) => set({ scheduledTime: e.target.value })} />
          </Field>
        </div>
        {recurring && (
          <div className="flex flex-col gap-3">
            <Segmented label="Jadwal pengulangan" value={f.recurKind} onChange={(recurKind) => set({ recurKind })}
              options={[['daily', 'Setiap hari'], ['weekdays', 'Hari terpilih'], ['custom', 'Kustom']]} />
            {f.recurKind === 'weekdays' && (
              <div className="grid grid-cols-7 gap-1" role="group" aria-label="Pilih hari">
                {WEEKDAY_ORDER.map((d) => (
                  <button key={d} type="button" aria-pressed={f.weekdays.includes(d)} onClick={() => toggleDay(d)}
                    className={`min-h-11 rounded-lg text-xs font-medium ${f.weekdays.includes(d) ? 'bg-accent text-white' : 'bg-raised text-muted'}`}>
                    {WEEKDAY_LABELS[d]}
                  </button>
                ))}
              </div>
            )}
            {f.recurKind === 'custom' && (
              <label className="flex items-center gap-2 text-sm">
                Ulangi setiap
                <input type="number" min={1} step={1} inputMode="numeric" className={`${field} w-20`} value={f.interval} onChange={(e) => set({ interval: e.target.value })} />
                hari
              </label>
            )}
            {errors.recurrence && <p role="alert" className="text-xs text-danger">{errors.recurrence}</p>}
          </div>
        )}
        {editing && <p className="text-xs text-muted">Perubahan berlaku mulai hari ini. Riwayat yang sudah tercatat tidak berubah.</p>}
        {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Batal</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  );
}
