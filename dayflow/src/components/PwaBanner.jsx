/** Tampilan murni notifikasi service worker. */
export default function PwaBanner({ offlineReady, needRefresh, onUpdate, onDismiss }) {
  if (!offlineReady && !needRefresh) return null;
  return (
    <div role="status" className="card fixed inset-x-4 top-[calc(1rem_+_env(safe-area-inset-top))] z-40 flex items-center gap-2 shadow-lg md:left-auto md:right-6 md:max-w-sm">
      <p className="flex-1 text-sm">{needRefresh ? 'Versi baru DayFlow tersedia.' : 'DayFlow siap dipakai offline.'}</p>
      {needRefresh && <button type="button" className="btn-primary" onClick={onUpdate}>Perbarui</button>}
      <button type="button" className="btn-ghost" onClick={onDismiss}>Tutup</button>
    </div>
  );
}
