import { useEffect, useRef } from 'react';

/** Notifikasi sementara. Tombol opsional: action = { label, onClick } (mis. "Lihat") dan onUndo ("Batalkan"). */
export default function UndoToast({ message, onUndo, action, onDismiss, duration = 6000 }) {
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    const id = setTimeout(() => dismiss.current(), duration);
    return () => clearTimeout(id);
  }, [duration]); // beri key unik per pesan agar pengatur waktunya mulai ulang
  return (
    <div role="status" className="card fixed inset-x-4 bottom-[calc(9rem_+_env(safe-area-inset-bottom))] z-20 flex items-center gap-3 shadow-lg md:bottom-28 md:left-auto md:right-8 md:max-w-sm">
      <p className="flex-1 text-sm">{message}</p>
      {action && <button type="button" className="btn-primary" onClick={action.onClick}>{action.label}</button>}
      {onUndo && <button type="button" className="btn-ghost" onClick={onUndo}>Batalkan</button>}
    </div>
  );
}
