import fs from "node:fs";
import path from "node:path";
import "./env";
import { getPool } from "../src/lib/db";

const MIGRATIONS_DIR = path.join(process.cwd(), "migrations");

function migrationFiles(): string[] {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

export async function ensureMigrationsTable(): Promise<void> {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

export async function appliedMigrations(): Promise<string[]> {
  await ensureMigrationsTable();
  const res = await getPool().query<{ name: string }>(
    "SELECT name FROM schema_migrations ORDER BY name",
  );
  return res.rows.map((r) => r.name);
}

export async function migrate(verbose = true): Promise<string[]> {
  await ensureMigrationsTable();
  const done = new Set(await appliedMigrations());
  const fresh: string[] = [];

  for (const file of migrationFiles()) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      fresh.push(file);
      if (verbose) console.log(`migrazione applicata: ${file}`);
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`migrazione fallita: ${file}`);
      throw err;
    } finally {
      client.release();
    }
  }
  return fresh;
}
