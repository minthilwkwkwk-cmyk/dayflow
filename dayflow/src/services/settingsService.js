import { db } from '../db/db.js';

export const setSetting = (key, value) => db.settings.put({ key, value });
export async function getSetting(key, fallback) {
  const row = await db.settings.get(key);
  return row ? row.value : fallback;
}
