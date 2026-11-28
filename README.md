# MAESTRO

**The World Is Your Canvas.** Un mondo digitale geolocalizzato: i contenuti nascono, crescono, muoiono o diventano immortali.

La prima schermata è la mappa mondiale. Ogni contenuto è una bandiera colorata per categoria, votata dalla comunità tramite un semaforo e mantenuta in vita dai Coin.

- Specifica: [`SPEC.md`](SPEC.md)
- Roadmap: [`ROADMAP.md`](ROADMAP.md)
- Regole per agenti/sviluppatori: [`AGENTS.md`](AGENTS.md)

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · MapLibre GL JS · PostgreSQL 16 + PostGIS

## Avvio rapido

Prerequisito: PostgreSQL 16 + `postgresql-16-postgis-3`.

```bash
cp .env.example .env.local      # poi compila DATABASE_URL
npm install
npm run db:migrate              # applica migrations/*.sql
npm run db:seed                 # categorie, parametri, contenuti di prova
npm run dev                     # http://localhost:3000
```

Verifica:

```bash
curl -s http://localhost:3000/api/health
npm run lint
npm run typecheck
npm run build
```

Verifica della mappa in browser (serve l'app su `:3001`):

```bash
npm run start -- -p 3001
npm run verify:map          # esce con codice 0 se ok, stampa screenshot in /tmp/opencode
```

Database da ricreare (distruttivo):

```bash
npm run db:reset -- --yes
```

## Deploy su Render

- Node è pinato da `.nvmrc` (22) e `engines` in `package.json`; `render.yaml` definisce build, start, health check e env var (Blueprint: il servizio va creato da repo → New → Blueprint, altrimenti i valori si impostano a mano nel dashboard).
- Env var obbligatorie in produzione: `DATABASE_URL` (URL interno del Postgres, stessa regione; l'URL esterno va con `?sslmode=require`), `SESSION_SECRET` (≥32 caratteri), `APP_URL` (`https://…onrender.com`: senza `https://` il cookie di sessione non riceve il flag `Secure` e l'accesso non funziona).
- Health check su `/`: il deploy non dipende dal database. `/api/health` torna 500 se il DB non risponde ed è quindi inadatto come health check.
- Migrazioni e seed non partono da solo: `npm run db:migrate` e `npm run db:seed` dal Render Shell (o via `preDeployCommand` in `render.yaml`).
- In caso di build fallita, le prime righe del log mostrano `==> Using Node version X (default)`: la parola `(default)` significa che il pin `.nvmrc` non è stato letto.

## Struttura

```
src/app        pagine e route handler (/api/*)
src/lib        db, wallet, lifecycle, auth
migrations     SQL versionate con PostGIS
scripts        migrate, seed, reset, status, backup
legacy         prototipo precedente (non usato)
backup         archivio storico intoccato
```

## Stato

MVP in sviluppo per fasi: `ROADMAP.md`. Le funzioni non ancora implementate sono dichiarate tali in quella tabella.
