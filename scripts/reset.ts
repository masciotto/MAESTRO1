import "./env";
import { getPool } from "../src/lib/db";
import { migrate } from "./migrations";

async function main() {
  if (!process.argv.includes("--yes")) {
    console.error(
      "reset: cancella TUTTI i dati del database. Riesegui con --yes per confermare:\n  npm run db:reset -- --yes",
    );
    process.exit(1);
  }

  const pool = getPool();
  console.log("drop schema public...");
  await pool.query("DROP SCHEMA IF EXISTS public CASCADE");
  await pool.query("CREATE SCHEMA public");
  await pool.query("GRANT ALL ON SCHEMA public TO public");

  const applied = await migrate(false);
  console.log(`schema ricreato, migrazioni: ${applied.join(", ")}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
