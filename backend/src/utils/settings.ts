import db from "../db";

let cache: Record<string, any> = {};
let lastFetched = 0;

export async function getSetting<T>(key: string, defaultValue: T): Promise<T> {
  const now = Date.now();
  // Cache for 1 minute
  if (now - lastFetched > 60000) {
    try {
      const [rows] = await db.query("SELECT setting_key, setting_value, setting_type FROM platform_settings") as any;
      const newCache: Record<string, any> = {};
      for (const row of rows) {
        if (row.setting_type === 'number') newCache[row.setting_key] = Number(row.setting_value);
        else if (row.setting_type === 'boolean') newCache[row.setting_key] = row.setting_value === 'true';
        else if (row.setting_type === 'json') newCache[row.setting_key] = JSON.parse(row.setting_value);
        else newCache[row.setting_key] = row.setting_value;
      }
      cache = newCache;
      lastFetched = now;
    } catch (e) {
      console.error("[settings] Error fetching platform settings", e);
      return defaultValue; // fallback
    }
  }
  return (cache[key] !== undefined) ? cache[key] as T : defaultValue;
}

export function clearSettingsCache() {
  lastFetched = 0;
}
