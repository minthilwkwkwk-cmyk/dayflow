import { db, newId } from './db.js';
import { SCHEMA_VERSION } from '../utils/constants.js';

export const DEFAULT_CATEGORIES = [
  { name: 'Work', color: '#38bdf8', icon: 'Briefcase' },
  { name: 'Learning', color: '#a78bfa', icon: 'GraduationCap' },
  { name: 'Finance', color: '#fbbf24', icon: 'Wallet' },
  { name: 'Health', color: '#fb7185', icon: 'HeartPulse' },
  { name: 'Self Development', color: '#34d399', icon: 'Sprout' },
  { name: 'Personal', color: '#94a3b8', icon: 'User' },
];

/** Aman dipanggil berulang: kategori default hanya dibuat sekali (ditandai di appMeta). */
export async function seedIfNeeded() {
  await db.transaction('rw', db.categories, db.appMeta, async () => {
    if (await db.appMeta.get('seeded')) return;
    // createdAt dimundurkan 1 ms per kategori: urutan bawaan terjaga dan selalu lebih awal dari kategori buatan pengguna.
    const now = Date.now();
    await db.categories.bulkAdd(DEFAULT_CATEGORIES.map((c, i) => ({ id: newId(), ...c, createdAt: now - (DEFAULT_CATEGORIES.length - i) })));
    await db.appMeta.bulkPut([
      { key: 'seeded', value: true },
      { key: 'schemaVersion', value: SCHEMA_VERSION },
    ]);
  });
}
