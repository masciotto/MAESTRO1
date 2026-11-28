import { query } from "./db";

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, { value: unknown; at: number }>();

export function invalidateSettingsCache(): void {
  cache.clear();
}

async function readSetting(key: string): Promise<unknown> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  const rows = await query<{ value: unknown }>(
    "SELECT value FROM settings WHERE key = $1",
    [key],
  );
  if (rows.length === 0) {
    throw new Error(`Impostazione "${key}" assente: eseguire npm run db:seed`);
  }
  cache.set(key, { value: rows[0].value, at: Date.now() });
  return rows[0].value;
}

export async function getNumberSetting(key: string): Promise<number> {
  const value = await readSetting(key);
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Impostazione "${key}" non è un numero`);
  }
  return value;
}

export async function getStringSetting(key: string): Promise<string | null> {
  const value = await readSetting(key);
  return typeof value === "string" ? value : null;
}

export async function getBooleanSetting(key: string): Promise<boolean> {
  const value = await readSetting(key);
  if (typeof value !== "boolean") {
    throw new Error(`Impostazione "${key}" non è un booleano`);
  }
  return value;
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const rows = await query<{ key: string; value: unknown }>(
    "SELECT key, value FROM settings ORDER BY key",
  );
  const out: Record<string, unknown> = {};
  for (const row of rows) out[row.key] = row.value;
  cache.clear();
  for (const row of rows) cache.set(row.key, { value: row.value, at: Date.now() });
  return out;
}
