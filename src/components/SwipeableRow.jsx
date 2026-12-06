import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SWIPE_WIDTH, isHorizontalIntent, isVerticalIntent, swipeOffset, swipeSettles } from '../utils/swipe.js';

/**
 * Baris yang bisa digeser ke kiri untuk menampilkan tombol hapus. Satu ketukan pada tombol = onDelete().
 * - touch-action: pan-y -> gulir vertikal tetap milik browser; hanya gerakan horizontal yang dipakai di sini.
 * - Keyboard/pembaca layar: tombol hapus bisa difokus (Tab); fokus otomatis membuka panelnya.
 * - Saat terbuka, mengetuk di luar baris atau di badan baris menutupnya (tanpa memicu aksi di dalam baris).
 */
export default function SwipeableRow({ onDelete, deleteLabel, children }) {
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState(null); // posisi (px) selama digeser; null saat diam
  const root = useRef(null);
  const gesture = useRef(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    const onOutside = (e) => { if (!root.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', onOutside);
    return () => document.removeEventListener('pointerdown', onOutside);
  }, [open]);

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    gesture.current = { x: e.clientX, y: e.clientY, startOpen: open, active: false, last: open ? -SWIPE_WIDTH : 0 };
  }
  function onPointerMove(e) {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.active) {
      if (isVerticalIntent(dx, dy)) { gesture.current = null; return; } // pengguna menggulir
      if (!isHorizontalIntent(dx, dy)) return;
      g.active = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    g.last = swipeOffset(g.startOpen, dx);
    setDrag(g.last);
  }
  function finish() {
    const g = gesture.current;
    gesture.current = null;
    if (!g?.active) return;
    suppressClick.current = true; // klik susulan setelah menggeser jangan menekan tombol di dalam baris
    setTimeout(() => { suppressClick.current = false; }, 60);
    setOpen(swipeSettles(g.last));
    setDrag(null);
  }
  function onClickCapture(e) {
    if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); return; }
    if (open) { e.stopPropagation(); e.preventDefault(); setOpen(false); }
  }

  const offset = drag ?? (open ? -SWIPE_WIDTH : 0);
  return (
    <li ref={root} className="relative overflow-hidden rounded-xl border border-line">
      <div className="absolute inset-y-0 right-0 flex" style={{ width: SWIPE_WIDTH }}>
        <button type="button" aria-label={deleteLabel} data-testid="swipe-delete"
          onClick={() => { setOpen(false); onDelete(); }}
          onFocus={(e) => {
            // Hanya fokus keyboard (Tab) yang membuka panel. Fokus yang dikembalikan oleh dialog setelah ketukan/klik tidak boleh
            // membuka ulang baris, karena itu menyembunyikan tombol di sisi kiri (mis. Pulihkan).
            let keyboard = true;
            try { keyboard = e.currentTarget.matches(':focus-visible'); } catch { /* browser lama tanpa :focus-visible */ }
            if (keyboard) setOpen(true);
          }}
          onBlur={() => setOpen(false)} /* Tab ke kontrol lain di baris yang sama juga menutup panel, agar tidak ada fokus pada kontrol yang terpotong */
          className="flex w-full flex-col items-center justify-center gap-1 bg-danger text-xs font-medium text-white">
          <Trash2 size={20} aria-hidden /> Hapus
        </button>
      </div>
      <div data-testid="swipe-surface" style={{ transform: `translateX(${offset}px)` }}
        className={`relative flex touch-pan-y select-none items-center gap-1 bg-surface pr-1 ${drag === null ? 'transition-transform duration-200' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={finish} onPointerCancel={finish}
        onClickCapture={onClickCapture}>
        {children}
      </div>
    </li>
  );
}
