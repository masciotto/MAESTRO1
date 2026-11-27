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
