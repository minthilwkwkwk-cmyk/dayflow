import { useEffect, useState } from 'react';
import { parseRoute } from '../utils/route.js';

/** Hash routing: tidak butuh konfigurasi server, aman di GitHub Pages dan saat offline. */
export function useHashRoute() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => { window.location.hash = `#/${r}`; }];
}
