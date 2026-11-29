import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db.js';
import { setSetting } from '../services/settingsService.js';

const KEY = 'dayflow:theme';
const readLocal = () => { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; } };

/**
 * localStorage dipakai agar tema langsung benar saat halaman dibuka (tanpa berkedip);
 * IndexedDB (settings) adalah sumber utama sehingga ikut ter-backup dan ter-restore.
 */
export function useTheme() {
  const [theme, setThemeState] = useState(readLocal);
  const stored = useLiveQuery(() => db.settings.get('theme'), [])?.value;

  const apply = useCallback((t) => {
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0f172a' : '#f6f7f4');
    try { localStorage.setItem(KEY, t); } catch { /* mode privat: tema tetap berlaku sesi ini */ }
    setThemeState(t);
  }, []);

  useEffect(() => { if ((stored === 'light' || stored === 'dark') && stored !== theme) apply(stored); }, [stored]); // eslint-disable-line react-hooks/exhaustive-deps
  const setTheme = useCallback((t) => { apply(t); setSetting('theme', t).catch(console.error); }, [apply]);
  return [theme, setTheme];
}
