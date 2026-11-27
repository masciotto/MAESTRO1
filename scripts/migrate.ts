import "./env";
import { getPool } from "../src/lib/db";
import { migrate } from "./migrations";

migrate()
  .then((applied) => {
    console.log(applied.length ? `completate: ${applied.length}` : "nessuna migrazione nuova");
    return getPool().end();
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
