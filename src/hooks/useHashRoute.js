import { useEffect, useState } from 'react';

export const ROUTES = ['dashboard', 'tasks', 'calendar', 'statistics', 'settings'];
const parse = () => { const h = window.location.hash.replace(/^#\/?/, ''); return ROUTES.includes(h) ? h : 'dashboard'; };

/** Hash routing: tidak butuh konfigurasi server, aman di GitHub Pages dan saat offline. */
export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => { window.location.hash = `#/${r}`; }];
}
