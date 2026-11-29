import { useEffect, useState } from 'react';
import { toDateStr } from '../utils/date.js';

/** Tanggal lokal hari ini; ikut berganti saat lewat tengah malam atau aplikasi dibuka kembali. */
export function useToday() {
  const [today, setToday] = useState(() => toDateStr());
  useEffect(() => {
    const check = () => setToday((prev) => { const now = toDateStr(); return now === prev ? prev : now; });
    const id = setInterval(check, 30000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); };
  }, []);
  return today;
}
