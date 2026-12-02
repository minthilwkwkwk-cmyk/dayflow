import { useRef } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, isValidDateStr } from '../utils/date.js';
import { formatDateID } from '../utils/format.js';

/**
 * Pindah tanggal: panah hari sebelumnya/berikutnya + ketuk tanggal untuk memilih dari kalender bawaan perangkat.
 * Input tanggal yang transparan menutupi label, jadi ketukan langsung mengenai input asli (andal di iOS/Android);
 * showPicker() membuka kalendernya di desktop.
 */
export default function DateNavigator({ date, today, onChange, subtitle }) {
  const input = useRef(null);
  const openPicker = () => { try { input.current?.showPicker?.(); } catch { /* browser tanpa showPicker: input tetap bisa diketik */ } };
  return (
    <div className="flex items-center justify-between gap-2">
      <button type="button" className="btn-ghost w-11 px-0" aria-label="Hari sebelumnya" onClick={() => onChange(addDays(date, -1))}>
        <ChevronLeft size={18} aria-hidden />
      </button>
      <div className="text-center">
        <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 font-medium hover:bg-raised">
          <CalendarDays size={16} aria-hidden className="text-muted" />
          <span>{formatDateID(date)}</span>
          <input ref={input} type="date" value={date} aria-label="Pilih tanggal" onClick={openPicker}
            onChange={(e) => { if (isValidDateStr(e.target.value)) onChange(e.target.value); }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        <p className="text-xs text-muted">
          {subtitle}
          {date !== today && (<> · <button type="button" className="text-accent underline" onClick={() => onChange(today)}>Ke hari ini</button></>)}
        </p>
      </div>
      <button type="button" className="btn-ghost w-11 px-0" aria-label="Hari berikutnya" onClick={() => onChange(addDays(date, 1))}>
        <ChevronRight size={18} aria-hidden />
      </button>
    </div>
  );
}
