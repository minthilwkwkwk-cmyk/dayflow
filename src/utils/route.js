export const ROUTES = ['tasks', 'dashboard', 'calendar', 'statistics', 'settings'];
export const DEFAULT_ROUTE = 'tasks'; // aplikasi langsung terbuka di menu Tugas

/** '#/calendar' -> 'calendar'; kosong atau tidak dikenal -> halaman awal. */
export function parseRoute(hash) {
  const h = String(hash ?? '').replace(/^#\/?/, '');
  return ROUTES.includes(h) ? h : DEFAULT_ROUTE;
}
