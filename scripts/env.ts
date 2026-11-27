import fs from "node:fs";
import path from "node:path";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const full = path.join(process.cwd(), file);
    if (fs.existsSync(full)) {
      try {
        process.loadEnvFile(full);
      } catch {
        // già caricato
      }
    }
  }
}

loadEnv();
