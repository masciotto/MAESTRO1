import "./env";
import { getPool } from "../src/lib/db";
import { appliedMigrations } from "./migrations";

async function main() {
  const pool = getPool();
  const ext = await pool.query<{ installed: boolean; version: string | null }>(
    `SELECT (SELECT count(*) > 0 FROM pg_extension WHERE extname = 'postgis') AS installed,
            (SELECT extversion FROM pg_extension WHERE extname = 'postgis') AS version`,
  );
  console.log(
    ext.rows[0].installed
      ? `PostGIS: ${ext.rows[0].version}`
      : "PostGIS: NON INSTALLATO nell'estensione del database (esegui npm run db:migrate)",
  );

  const applied = await appliedMigrations();
  console.log(`migrazioni applicate: ${applied.length}`);
  for (const m of applied) console.log(`  - ${m}`);

  const counts = await pool.query(
    `SELECT (SELECT count(*) FROM categories) AS categories,
            (SELECT count(*) FROM settings) AS settings,
            (SELECT count(*) FROM posts) AS posts`,
  );
  console.log("contenuti:", counts.rows[0]);
}

main()
  .then(() => getPool().end())
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
