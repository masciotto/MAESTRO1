# AGENTS.md — MAESTRO

Istruzioni permanenti per gli agenti opencode che lavorano su MAESTRO.

## Cos'è MAESTRO

MAESTRO è una piattaforma digitale geolocalizzata: la prima schermata è una **mappa mondiale** con bandiere colorate per categoria. Chiunque può pubblicare contenuti ancorati a una posizione, esprimere un giudizio con il semaforo, guadagnare e spendere Coin, e scoprire tesori e attività commerciali.

- Specifica di prodotto: `SPEC.md`
- Fasi e stato: `ROADMAP.md`
- Visione AR precedente (fuori perimetro): `legacy/ROADMAP-AR-visione-precedente.md`
- Prototipo precedente (non usato): `legacy/`

Non assumere che questi file siano aggiornati: verifica con `git status`, `git log` e ispezione dei file.

## Stato attuale del repository

Data di riferimento: 28 novembre 2026.

- Percorso: `/home/ciccino/Progetti/MAESTRO`
- Stack: Next.js 16 (App Router) + TypeScript + Tailwind 4 + MapLibre GL + PostgreSQL/PostGIS.
- Backend: route handler Next.js in `src/app/api/`, accesso dati in `src/lib/db.ts` (pg, nessun ORM).
- Database: PostgreSQL 16 locale con PostGIS 3.4; database `maestro`, URL in `.env.local`.
- Migrazioni: `migrations/*.sql` applicate da `npm run db:migrate` (runner `scripts/migrations.ts`).
- Seed: `npm run db:seed` (categorie, parametri, contenuti di prova).
- Comandi: `npm run dev | build | lint | typecheck | db:migrate | db:seed | db:reset | db:status | verify:map`.
- Fasi: 0, 1 e 2 completate (la Fase 2 è verificata e2e ma **non committata**: 3 file modificati + 10 path non tracciati); la mappa è verificata con `npm run verify:map` su un server attivo su `:3001`.
- Deploy Render: Node pinato da `.nvmrc` (22) + `engines`; `render.yaml` (Blueprint) con `healthCheckPath: /`, build `npm ci && npm run build`, start `npm start`. Env var prod obbligatorie: `DATABASE_URL`, `SESSION_SECRET`, `APP_URL=https://…` (senza `https://` il cookie di sessione non riceve `Secure`). `/api/health` torna 500 senza DB: non usarlo come health check. Migrazioni/seed vanno lanciati a mano (Render Shell) finché non c'è `preDeployCommand`.
- Non esistono ancora: wallet operativo, voti, gioco, attività commerciali, tesori, admin, i18n, test automatici, CI.

## Comandi

Eseguire dalla root del progetto:

```bash
cd /home/ciccino/Progetti/MAESTRO
npm run dev                 # sviluppo su http://localhost:3000
npm run lint                # eslint
npm run typecheck           # tsc --noEmit
npm run build               # build di produzione
npm run db:status           # versione PostGIS + migrazioni applicate
npm run db:migrate          # applica le migrazioni mancanti
npm run db:seed             # seed idempotente
npm run db:reset -- --yes   # DISTRUTTIVO: ricrea schema e migra
npm run verify:map          # verifica browser della mappa (serve app su :3001)
```

- `verify:map` lancia Chrome headless (puppeteer-core) e verifica: tile caricate, cluster, bandiere, pannello contenuto, filtro categorie, tema scuro, viewport mobile. Output JSON con `ok: true|false`, screenshot in `/tmp/opencode/maestro-map*.png`. Per eseguirla: `npm run build && npm run start -- -p 3001`, poi `npm run verify:map`.
- `.env.local` è ignorato da git; `.env.example` elenca tutte le variabili, senza valori reali.
- Se un comando non esiste, non inventarlo: dichiaralo e proponi di aggiungerlo.

## Trappole note

1. **Filtro bbox su `geog`:** `geog && ST_MakeEnvelope(...)::geography` (e `ST_Intersects` con poligoni geography) dà risultati errati su PostGIS 3.4: al pianeta tornava 0 righe. Usare `geog::geometry && ST_MakeEnvelope(...)`, indicizzato da `migrations/0002_posts_bbox_index.sql`. `ST_DWithin(geog, ...)` per la prossimità è corretto e usa l'indice geography.
2. **CSS di MapLibre vince su Tailwind:** `.maplibregl-map{position:relative}` sovrascrive `absolute inset-0` sul contenitore della mappa → altezza 0 e nessuna tile renderizzata. Il contenitore va dimensionato con `h-full w-full`.
3. **Tile provider:** in dev OSM standard (chiaro) + Esri Dark Gray (scuro), URL in `.env.local`. CARTO senza chiave risponde 200 con il watermark "API KEY REQUIRED": contare le risposte 200 non basta, vanno guardate le tile.

## Regole non negoziabili

1. **La mappa è il prodotto.** Nessun feed, follower o algoritmo di raccomandazione come elemento centrale.
2. **Bandiera = contenuto, semaforo = gradimento.** Mai confonderli.
3. **Wallet e voti si gestiscono solo lato server.** Nessun saldo, voto o durata calcolata dal client.
4. **Ogni movimento Coin ha una riga in `coin_ledger` con `balance_after` e `idempotency_key`.**
5. **Le ricompense non vengono mai assegnate due volte** per la stessa soglia dello stesso post.
6. **Nessuna rimozione automatica di contenuti:** moderazione notice-and-action con motivi registrati in `audit_logs`.
7. **PostgreSQL + PostGIS è il database di produzione.** Ogni modifica allo schema passa da una migrazione versionata.
8. **Nessun segreto nel repository.** Solo variabili d'ambiente e `.env.example`.
9. **Nessun valore economico o temporale hardcoded:** vive in `settings` ed è editabile dall'admin.
10. **La posizione dichiarata dal client non è una prova.** Controlli di prossimità e riscatto valgono solo se lato server.
11. **Non toccare `backup/` né `legacy/backend/maestro.db`** senza conferma esplicita.
12. **Nessun comando distruttivo** (`git reset --hard`, `git clean`, `rm -rf`, force push) senza conferma.
13. **Non fare commit** se l'utente non lo chiede esplicitamente.

## Workflow di lavoro

1. Leggere `AGENTS.md`, `SPEC.md` e `ROADMAP.md` prima di ogni task non banale.
2. Ispezionare i file e lo stato git prima di modificare.
3. Per task multi-step, usare una todo list aggiornata in tempo reale.
4. Fare la modifica più piccola e coerente; evitare refactor non richiesti.
5. Eseguire i controlli disponibili (`lint`, `typecheck`, `build`, test dei moduli critici) e dichiarare cosa non è verificabile.
6. Aggiornare `ROADMAP.md` quando cambia una fase, una decisione o un'assunzione importante.
7. Chiudere con: cosa è stato fatto, file toccati (`file:riga`), verifica eseguita, rischi residui.

## Definition of done

- funziona localmente o è documentato perché non è verificabile;
- gestisce errori e valida gli input;
- non introduce segreti né regressioni di sicurezza;
- ha una verifica esplicita (test o manuale dichiarata);
- la documentazione pertinente è aggiornata;
- non lascia TODO impliciti né comandi rotti;
- le funzioni incomplete sono dichiarate incomplete.

## Decisioni aperte

Vedi `ROADMAP.md` → "Decisioni aperte note" in `SPEC.md`:

- provider tile a pagamento per la produzione;
- SMTP per la verifica email;
- prezzo definitivo registrazione commerciale;
- soglie di longevità definitive.

Se un task dipende da una di queste, fermarsi e chiedere.

## Stile

- Documentazione e testi utente in italiano.
- Codice e identificatori seguono lo stile dei file circostanti.
- Niente commenti nel codice se non richiesti.
- Risposte concise, tecniche, con riferimenti a file e righe.
