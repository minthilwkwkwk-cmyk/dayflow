export const PRIORITIES = {
  high: { label: 'Tinggi', rank: 0 },
  medium: { label: 'Sedang', rank: 1 },
  low: { label: 'Rendah', rank: 2 },
};
export const PRIORITY_IDS = Object.keys(PRIORITIES);

export const WEEK_START = 1; // Senin. Menjadi preferensi pengguna di Phase 4 (Settings).
export const WEEKDAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']; // index = Date.getDay()
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // tampilan Senin..Minggu

export const SCHEMA_VERSION = 1; // versi skema database + format backup

export const CATEGORY_ICON_NAMES = [
  'Briefcase', 'GraduationCap', 'Wallet', 'HeartPulse', 'Sprout', 'User', 'BookOpen', 'Dumbbell',
  'Coffee', 'Music', 'ShoppingCart', 'Plane', 'Code', 'Star', 'Target', 'Palette',
];
export const CATEGORY_COLORS = ['#38bdf8', '#a78bfa', '#fbbf24', '#fb7185', '#34d399', '#94a3b8', '#f97316', '#2dd4bf'];
