import Dexie from 'dexie';
import { SCHEMA_VERSION } from '../utils/constants.js';

export { SCHEMA_VERSION }; // sumber tunggal di constants.js; dipakai juga oleh backup JSON

export const db = new Dexie('dayflow');

/**
 * STRATEGI MIGRASI
 * - Jangan pernah mengubah blok version() yang sudah dirilis. Tambahkan blok baru:
 *     db.version(2).stores({ ... }).upgrade(tx => { ...transformasi data lama... });
 * - Naikkan SCHEMA_VERSION bersamaan, dan buat fungsi migrasi backup lama -> baru.
 * - Hanya index yang ditulis di stores(); field lain tetap tersimpan bebas.
 */
db.version(1).stores({
  // Boolean tidak valid sebagai key IndexedDB, jadi isActive/completed difilter di memori.
  tasks: 'id, categoryId, type, scheduledDate',
  // &[taskId+date] = unique: pagar terakhir agar tidak ada instance duplikat.
  taskInstances: 'id, &[taskId+date], date, taskId, categoryId',
  categories: 'id, name',
  settings: 'key',
  appMeta: 'key',
});

export const newId = () => crypto.randomUUID();
