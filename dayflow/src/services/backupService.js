import { db } from '../db/db.js';
import { SCHEMA_VERSION } from '../utils/constants.js';
import { backupFilename, createBackup, STORES } from '../utils/backup.js';
import { instancesToCsv } from '../utils/csv.js';
import { toDateStr } from '../utils/date.js';
import { seedIfNeeded } from '../db/seed.js';
import { syncInstances } from './instanceService.js';

const allTables = () => STORES.map((s) => db[s]);

export async function readAllData() {
  return db.transaction('r', ...allTables(), async () => {
    const out = {};
    for (const s of STORES) out[s] = await db[s].toArray();
    return out;
  });
}

export async function exportBackupJson(now = new Date()) {
  const backup = createBackup(await readAllData(), now);
  return { filename: backupFilename(toDateStr(now)), content: JSON.stringify(backup, null, 2), counts: Object.fromEntries(STORES.map((s) => [s, backup.data[s].length])) };
}

export async function exportCsv(now = new Date()) {
  const instances = await db.taskInstances.toArray();
  // BOM agar Excel membaca UTF-8 dengan benar
  return { filename: `dayflow-riwayat-${toDateStr(now)}.csv`, content: `\uFEFF${instancesToCsv(instances)}`, rows: instances.length };
}

/**
 * Mengganti seluruh data dengan backup yang SUDAH divalidasi (validateBackup). Seluruh penggantian
 * berjalan dalam satu transaksi: bila ada kegagalan, transaksi dibatalkan dan data lama tidak berubah.
 */
export async function restoreBackup(backup, today) {
  await db.transaction('rw', ...allTables(), async () => {
    for (const s of STORES) await db[s].clear();
    for (const s of STORES) if (backup.data[s].length) await db[s].bulkAdd(backup.data[s]);
    await db.appMeta.put({ key: 'seeded', value: true });
    await db.appMeta.put({ key: 'schemaVersion', value: SCHEMA_VERSION });
  });
  await syncInstances(today); // melengkapi hari yang terlewat sejak backup dibuat
}

/** Menghapus semua data lalu mengembalikan kategori default. */
export async function resetAllData() {
  await db.transaction('rw', ...allTables(), async () => {
    for (const s of STORES) await db[s].clear();
  });
  await seedIfNeeded();
}
