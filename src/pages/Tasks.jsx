import { useEffect, useState } from 'react';
import { CalendarCheck, ListChecks, Plus } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import FilterBar from '../components/FilterBar.jsx';
import DateNavigator from '../components/DateNavigator.jsx';
import TaskItem from '../components/TaskItem.jsx';
import TaskForm from '../components/TaskForm.jsx';
import UndoToast from '../components/UndoToast.jsx';
import ChoiceDialog from '../components/ChoiceDialog.jsx';
import InstanceForm from '../components/InstanceForm.jsx';
import { useCategories, useInstancesOn, useLastCategory, useTasks } from '../hooks/useData.js';
import { ensureInstancesForDate, skipInstance, toggleInstance, unskipInstance } from '../services/instanceService.js';
import { deleteTask, undoDeleteTask } from '../services/taskService.js';
import { deleteMessage } from '../utils/deleteMessage.js';
import { rowActions } from '../utils/rowActions.js';
import { saveMessage } from '../utils/saveMessage.js';
import { summarize } from '../utils/stats.js';
import { DEFAULT_FILTERS, filterInstances, sortInstances } from '../utils/taskFilters.js';

const filtersActive = (f) => Object.keys(DEFAULT_FILTERS).some((k) => f[k] !== DEFAULT_FILTERS[k]);

export default function Tasks({ today }) {
  const [date, setDate] = useState(today);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [editor, setEditor] = useState(null);         // null = tertutup; { task? } = form tugas terbuka
  const [toast, setToast] = useState(null);           // { id, message, undo?, action? }
  const [choice, setChoice] = useState(null);         // { kind: 'delete' | 'edit', instance, template }: cakupan untuk rutinitas
  const [onceEditor, setOnceEditor] = useState(null); // { instance }: ubah hanya satu tanggal

  const categories = useCategories();
  const tasks = useTasks();
  const instances = useInstancesOn(date);
  const lastCategory = useLastCategory();

  useEffect(() => { ensureInstancesForDate(date, today).catch(console.error); }, [date, today]);

  if ([categories, tasks, instances].some((x) => x === undefined)) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Memuat…</p>;
  }

  const catById = new Map(categories.map((c) => [c.id, c]));
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const showToast = (message, undo, action) => setToast({ id: Date.now(), message, undo, action });

  // Setelah menyimpan: sebutkan kapan tugas muncul. Tombol "Lihat" bila tugas tidak terlihat sekarang
  // (tanggal lain, atau tersembunyi oleh filter yang aktif); melompat ke tanggalnya dan mereset filter.
  function onSaved(task, created) {
    ensureInstancesForDate(date, today).catch(console.error); // tanggal yang sedang dibuka bisa di luar cakrawala jadwal
    const { text, target } = saveMessage(task, { created, today });
    const needsJump = target && (target !== date || filtersActive(filters));
    showToast(text, undefined, needsJump ? { label: 'Lihat', onClick: () => { setFilters(DEFAULT_FILTERS); setDate(target); setToast(null); } } : undefined);
  }

  async function removeFromRow(instance, template) {
    try {
      const snapshot = await deleteTask(template.id, today);
      if (!snapshot.task) return; // sudah terhapus (mis. ketukan ganda)
      showToast(deleteMessage(template, instance, today), () => undoDeleteTask(snapshot));
    } catch (e) {
      console.error(e);
      showToast('Tugas gagal dihapus. Coba lagi.');
    }
  }
  async function skipRow(instance, template) {
    setChoice(null);
    try {
      await skipInstance(instance.id);
      showToast(`"${template.title}" dilewati hanya untuk tanggal ini. Tidak dihitung gagal.`, () => unskipInstance(instance.id));
    } catch (e) {
      console.error(e);
      showToast(e.message || 'Gagal melewati tugas. Coba lagi.');
    }
  }
  async function runUndo() {
    const undo = toast?.undo;
    setToast(null);
    if (!undo) return;
    try { await undo(); } catch (e) { console.error(e); showToast(e.message || 'Gagal membatalkan.'); }
  }
  // Rutinitas berulang: tanya cakupannya ("hanya tanggal ini" vs "seluruh rutinitas"). Tugas sekali jalan: langsung.
  const deleteRow = (instance, template) =>
    (rowActions(instance, template, today).canSkip ? setChoice({ kind: 'delete', instance, template }) : removeFromRow(instance, template));
  const editRow = (instance, template) =>
    (rowActions(instance, template, today).canEditOnce ? setChoice({ kind: 'edit', instance, template }) : setEditor({ task: template }));

  const patch = (p) => setFilters((f) => ({ ...f, ...p }));
  const visible = sortInstances(filterInstances(instances, filters));
  const sum = summarize(instances); // tugas yang dilewati tidak dihitung
  const skippedCount = instances.filter((i) => i.skipped).length;
  const progress = instances.length === 0 ? 'Tidak ada tugas terjadwal'
    : sum.total === 0 ? 'Semua tugas dilewati'
    : `${sum.completed} dari ${sum.total} selesai${skippedCount ? ` · ${skippedCount} dilewati` : ''}`;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Tugas</h1>

      <FilterBar filters={filters} onChange={patch} categories={categories} showStatus />
      <DateNavigator date={date} today={today} onChange={setDate} subtitle={progress} />

      {instances.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="Tidak ada tugas pada tanggal ini">
          {tasks.length === 0 ? 'Tekan tombol Tambah untuk membuat tugas pertama.' : 'Tidak ada tugas atau rutinitas yang dijadwalkan pada tanggal ini.'}
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState icon={ListChecks} title="Tidak ada hasil">Ubah atau hapus filter untuk melihat tugas lain.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((i) => {
            const template = taskById.get(i.taskId);
            return (
              <TaskItem key={i.id} instance={i} category={catById.get(i.categoryId)}
                onToggle={(id) => toggleInstance(id).catch(console.error)}
                onEdit={template ? () => editRow(i, template) : undefined}
                onDelete={template ? () => deleteRow(i, template) : undefined}
                onRestore={i.skipped ? (id) => unskipInstance(id).catch(console.error) : undefined} />
            );
          })}
        </ul>
      )}

      <button type="button" onClick={() => setEditor({})} aria-label="Tambah tugas"
        className="btn-primary fixed bottom-[calc(4.75rem_+_env(safe-area-inset-bottom))] right-4 z-10 h-14 rounded-full px-5 shadow-lg md:bottom-8 md:right-8">
        <Plus size={20} aria-hidden /> Tambah
      </button>

      {toast && <UndoToast key={toast.id} message={toast.message} action={toast.action} onUndo={toast.undo ? runUndo : undefined} onDismiss={() => setToast(null)} />}

      {choice?.kind === 'delete' && (
        <ChoiceDialog title={`Hapus "${choice.template.title}"?`} message="Ini rutinitas berulang. Pilih cakupannya." onCancel={() => setChoice(null)}
          options={[
            { label: 'Lewati hanya tanggal ini', description: 'Rutinitas tetap berjalan di hari lain. Tanggal ini tidak dihitung gagal.', onSelect: () => skipRow(choice.instance, choice.template) },
            { label: 'Hapus seluruh rutinitas', description: 'Tidak dijadwalkan lagi mulai hari ini. Riwayat tetap tersimpan.', danger: true,
              onSelect: () => { const c = choice; setChoice(null); removeFromRow(c.instance, c.template); } },
          ]} />
      )}
      {choice?.kind === 'edit' && (
        <ChoiceDialog title={`Ubah "${choice.template.title}"?`} message="Ini rutinitas berulang. Pilih cakupannya." onCancel={() => setChoice(null)}
          options={[
            { label: 'Ubah hanya tanggal ini', description: 'Judul, kategori, prioritas, atau jam untuk satu tanggal. Hari lain tidak berubah.',
              onSelect: () => { setOnceEditor({ instance: choice.instance }); setChoice(null); } },
            { label: 'Ubah seluruh rutinitas', description: 'Berlaku mulai hari ini. Riwayat tidak berubah.',
              onSelect: () => { setEditor({ task: choice.template }); setChoice(null); } },
          ]} />
      )}
      {onceEditor && <InstanceForm instance={onceEditor.instance} categories={categories} today={today} onClose={() => setOnceEditor(null)} />}

      {editor && (
        <TaskForm task={editor.task} categories={categories} today={today} defaultDate={date >= today ? date : today} defaultCategoryId={lastCategory}
          onSaved={onSaved} onClose={() => setEditor(null)} />
      )}
    </div>
  );
}
