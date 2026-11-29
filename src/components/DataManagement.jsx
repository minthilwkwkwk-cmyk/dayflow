import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, RotateCcw, Trash2, Upload } from 'lucide-react';
import ConfirmDialog from './ConfirmDialog.jsx';
import { exportBackupJson, exportCsv, resetAllData, restoreBackup } from '../services/backupService.js';
import { parseBackupText } from '../utils/backup.js';
import { downloadFile } from '../utils/download.js';
import { formatDateID } from '../utils/format.js';
import { toDateStr } from '../utils/date.js';

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const Action = ({ icon: Icon, title, desc, onClick, busy, danger }) => (
  <button type="button" onClick={onClick} disabled={busy}
    className={`flex min-h-14 items-center gap-3 rounded-xl border border-line px-3 py-2 text-left hover:bg-raised disabled:opacity-50 ${danger ? 'text-danger' : ''}`}>
    <Icon size={18} aria-hidden className="shrink-0" />
    <span><span className="block text-sm font-medium">{title}</span><span className="block text-xs text-muted">{desc}</span></span>
  </button>
);

export default function DataManagement({ today }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null); // { type: 'ok' | 'error', text, details? }
  const [pending, setPending] = useState(null); // backup tervalidasi, menunggu konfirmasi
  const [confirmReset, setConfirmReset] = useState(false);

  async function run(fn) {
    setBusy(true);
    setNotice(null);
    try { await fn(); } catch (e) { console.error(e); setNotice({ type: 'error', text: 'Aksi gagal. Data Anda tidak diubah oleh aksi ini.' }); }
    setBusy(false);
  }

  const onExportJson = () => run(async () => {
    const { filename, content, counts } = await exportBackupJson();
    downloadFile(filename, content, 'application/json');
    setNotice({ type: 'ok', text: `Backup disimpan (${counts.tasks} tugas, ${counts.taskInstances} catatan checklist).` });
  });
  const onExportCsv = () => run(async () => {
    const { filename, content, rows } = await exportCsv();
    downloadFile(filename, content, 'text/csv;charset=utf-8');
    setNotice({ type: 'ok', text: `CSV disimpan (${rows} baris).` });
  });

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ''; // izinkan memilih file yang sama lagi
    if (!file) return;
    setNotice(null);
    if (file.size > MAX_FILE_BYTES) return setNotice({ type: 'error', text: 'File terlalu besar untuk berupa backup DayFlow.' });
    let text;
    try { text = await file.text(); } catch { return setNotice({ type: 'error', text: 'File tidak dapat dibaca.' }); }
    const result = parseBackupText(text);
    if (!result.valid) return setNotice({ type: 'error', text: 'File backup tidak valid. Data Anda tidak diubah.', details: result.errors.slice(0, 5) });
    setPending(result);
  }

  async function confirmRestore() {
    await restoreBackup(pending.backup, today);
    setNotice({ type: 'ok', text: 'Data berhasil dipulihkan dari backup.' });
    setPending(null);
  }
  async function confirmResetNow() {
    await resetAllData();
    setNotice({ type: 'ok', text: 'Semua data telah dihapus. Kategori default dibuat ulang.' });
    setConfirmReset(false);
  }

  return (
    <section className="card" aria-labelledby="set-data">
      <h2 id="set-data" className="mb-3 font-semibold">Data</h2>
      <p className="mb-3 text-sm text-muted">Semua data tersimpan di perangkat ini. Buat backup secara berkala. Di iPhone/iPad, pasang DayFlow ke Layar Utama agar Safari tidak menghapus data otomatis saat lama tidak dibuka.</p>
      <div className="grid gap-2 md:grid-cols-2">
        <Action icon={Download} title="Ekspor backup (JSON)" desc="Seluruh tugas, riwayat, kategori, dan pengaturan" onClick={onExportJson} busy={busy} />
        <Action icon={Upload} title="Impor backup (JSON)" desc="Mengganti semua data saat ini" onClick={() => fileRef.current?.click()} busy={busy} />
        <Action icon={FileSpreadsheet} title="Ekspor riwayat (CSV)" desc="Satu baris per catatan checklist, untuk Excel/Sheets" onClick={onExportCsv} busy={busy} />
        <Action icon={Trash2} title="Reset data aplikasi" desc="Menghapus semua data secara permanen" onClick={() => setConfirmReset(true)} busy={busy} danger />
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Pilih file backup" />

      {notice && (
        <div role={notice.type === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-xl px-3 py-2 text-sm ${notice.type === 'error' ? 'bg-danger/15 text-danger' : 'bg-accent/15 text-accent'}`}>
          <p>{notice.text}</p>
          {notice.details && <ul className="mt-1 list-disc pl-5 text-xs">{notice.details.map((d) => <li key={d}>{d}</li>)}</ul>}
        </div>
      )}

      {pending && (
        <ConfirmDialog title="Pulihkan dari backup?" confirmLabel="Ganti data saya" onCancel={() => setPending(null)} onConfirm={confirmRestore}
          message={`Backup tanggal ${formatDateID(toDateStr(new Date(pending.backup.exportedAt)), { day: 'numeric', month: 'long', year: 'numeric' })} berisi ${pending.counts.tasks} tugas, ${pending.counts.taskInstances} catatan checklist, dan ${pending.counts.categories} kategori. Seluruh data yang ada sekarang akan DIGANTI dan tidak bisa dikembalikan. Ekspor backup dulu bila perlu.`} />
      )}
      {confirmReset && (
        <ConfirmDialog title="Reset semua data?" confirmLabel="Hapus semua data" onCancel={() => setConfirmReset(false)} onConfirm={confirmResetNow}
          message="Semua tugas, riwayat checklist, kategori, dan pengaturan akan dihapus permanen dari perangkat ini. Tindakan ini tidak bisa dibatalkan. Ekspor backup dulu bila Anda mungkin membutuhkannya." />
      )}
    </section>
  );
}
