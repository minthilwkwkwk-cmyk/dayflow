import { parseDateStr } from './date.js';

export function formatDateID(s, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  return new Intl.DateTimeFormat('id-ID', opts).format(parseDateStr(s));
}

export function greetingFor(hour) {
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export const formatShortDate = (s) => formatDateID(s, { day: 'numeric', month: 'short' });
export const formatHistoryDate = (s) => formatDateID(s, { weekday: 'short', day: 'numeric', month: 'short' });
