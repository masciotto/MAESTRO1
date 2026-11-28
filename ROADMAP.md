# MAESTRO — Roadmap

> La specifica di prodotto è in `SPEC.md`. Questo file traccia le fasi, lo stato e i rischi.
> La vecchia roadmap AR è in `legacy/ROADMAP-AR-visione-precedente.md` (fuori perimetro MVP).

Ultimo aggiornamento: 27 novembre 2026.

## Stato

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Fondamenta: repo, stack, DB, documenti | **completata** |
| 1 | Mappa mondiale con bandiere | **completata** |
| 2 | Autenticazione e account | **completata** (codice non committato) |
| 3 | Pubblicazione e wallet | da fare |
| 4 | Semaforo e ciclo di vita | da fare |
| 5 | Economia completa (Stripe test, ricompense) | da fare |
| 6 | Gioco Mooney "Play or Pay" | da fare |
| 7 | Attività commerciali e tesori | da fare |
| 8 | Pannello amministrativo, i18n, PWA, backup | da fare |
| 9 | Seed di lancio e KPI | da fare |

**Regola:** una fase si chiude solo se il suo criterio di accettazione è verificato. Nessuna funzionalità viene dichiarata completata se non lo è.

## Fase 0 — Fondamenta

- [x] Prototipo AR spostato in `legacy/` (repository ripulito, storia git conservata)
- [x] Stack scelto: Next.js 16 + TypeScript + Tailwind 4 + MapLibre GL + PostgreSQL/PostGIS
- [x] Migrazioni SQL versionate (`migrations/`) con runner e `db:reset`
- [x] Seed: categorie, parametri `settings`, contenuti di prova distribuiti nel mondo
- [x] `.env.example` (nessun segreto in repo), strato `src/lib/db.ts`
- [x] Documenti: `SPEC.md`, `ROADMAP.md`, `AGENTS.md`, `README.md`
- [x] Database `maestro` creato + `npm run db:migrate` + `npm run db:seed` (156 contenuti, 5 categorie, 22 parametri)
- [x] `npm run lint`, `npm run typecheck`, `npm run build` verdi
- [x] `GET /api/health` risponde con versione PostGIS e conteggio contenuti

## Fase 1 — La mappa mondiale (priorità assoluta)

- [x] `/` = mappa a tutto schermo, bandiere per categoria, cluster numerici che si sciolgono allo zoom
- [x] Popup contenuto, ricerca luoghi, "posizione mia", filtro categorie, tema chiaro/scuro
- [x] Legenda, saldo Coin (placeholder), pulsante *Pubblica* (placeholder dichiarato)
- [x] Responsive (mobile + desktop)

**Accettazione:** apro l'app → pianeta con bandiere; zoom su una città → bandiere; click → contenuto; filtro nasconde tipologie.
**Verifica (27/11/2026):** `npm run verify:map` → `ok: true` (server su :3001): canvas, 24 cluster al pianeta, espansione cluster → 2 bandiere, click → pannello "Nuova Delhi — Luce del mattino", filtro `categories=arte`, tema scuro (tile Esri), viewport 390×844 senza overflow, 125/125 tile HTTP 200, zero errori console.

Correzioni fatte in questa sessione:

- container mappa `absolute inset-0` sovrascritto da `.maplibregl-map{position:relative}` (maplibre-gl.css) → altezza 0 e nessuna tile renderizzata: ora `h-full w-full` (`src/components/map/MapShell.tsx:369`);
- filtro bbox su `geog::geometry && ST_MakeEnvelope(...)` invece di `geog && ...::geography` (operatore geography errato: restituiva 0 risultati al pianeta) + migrazione `0002_posts_bbox_index.sql`;
- provider tile dev: CARTO restituiva il watermark "API KEY REQUIRED" → OSM standard (chiaro) e Esri Dark Gray (scuro), scelta confermata dall'utente;
- `scripts/verify-map.mjs` era non eseguibile (variabili fuori scope) e ora copre tutta l'accettazione.

## Fase 2 — Autenticazione e account

- [x] Registrazione email+password con token di verifica (in dev: token nei log)
- [x] Login/logout, sessione cookie httpOnly
- [x] Nickname anonimo, pubblicazione anonima
- [x] Area `/account`: pubblicazioni, voti ricevuti, saldo, ledger

**Verifica (28/11/2026):** flusso e2e verificato su `:3001` (build di produzione): register → 201 con `verify_token`; login prima della verifica → 403 `needs_verification`; verify → sessione; `/api/v1/auth/me` → utente; `/account` autenticato → 200 con "Il tuo account"; `/account` senza sessione → redirect a `/login?next=/account` (verificato in Chrome headless); PATCH nickname → ok; logout → `/me` torna `null`; re-login → ok. Cookie `maestro_session` httpOnly; flag `Secure` solo se `APP_URL` parte con `https://` (da impostare su Render).
**Nota:** modifiche Fase 2 ancora non committate (`git status`): 3 file modificati + 10 path non tracciati.

## Deploy — Render (28/11/2026)

Diagnosi del deploy fallito (il log Render non era disponibile; causa più probabili mitigata):

- Node non pinato: creato `.nvmrc` (22) + `engines` (`>=22 <25`); Render legge `.nvmrc` con priorità rispetto al default del servizio (dipende dalla data di creazione, fino a Node 14 per servizi antichi).
- Health check: creato `render.yaml` con `healthCheckPath: /` (pagina statica). `/api/health` torna 500 se il DB non risponde ed è inadatto come health check.
- Env var di produzione documentate in `.env.example`, `render.yaml` e README: `DATABASE_URL` (URL interno; esterno con `?sslmode=require`), `SESSION_SECRET`, `APP_URL=https://…` (senza `https://` il cookie non riceve `Secure` e l'accesso non funziona).
- Build senza `.env.local` verificato su clone pulito (codice committato e lavoro Fase 2): entrambi verdi. Lockfile sync (`npm ci` ok), devDeps installate anche con `NODE_ENV=production` (npm 10).
- Rischio residuo: build locale con picco ~412 MB; Render free tier 512 MB → se il log mostra OOM/exit 137, passare a standard o ridurre i worker.

## Fase 3 — Pubblicazione e wallet

- [ ] Form pubblicazione: categoria, testo/media, scelta posizione su mappa, visibilità globale/prossimità
- [ ] Costo da `settings`, debito atomico, `coin_ledger`
- [ ] Upload file con validazione MIME e limiti
- [ ] Bandiera nuova visibile immediatamente sulla mappa

**Accettazione:** saldo insufficiente → rifiutato; ledger sempre coerente.

## Fase 4 — Semaforo e ciclo di vita

- [ ] Pop-up semaforo obbligatorio alla chiusura (`vote_required_to_close`)
- [ ] Un voto per utente, sostituibile; conteggi pubblici
- [ ] Calcolo durata: +1g/10 verdi, −1g/10 rossi, limiti e durata minima
- [ ] Job di scadenza + ripubblicazione a 1 Coin

**Accettazione:** test automatici sul calcolo durata; contenuti scaduti escono dalla mappa.

## Fase 5 — Economia completa

- [ ] Pacchetti Coin con Stripe test mode (checkout session + webhook idempotente)
- [ ] Crediti amministrativi
- [ ] Ricompense per soglie (una tantum, utenti distinti, antifrode)

**Accettazione:** mai saldo negativo; webhook doppio → un solo accredito.

## Fase 6 — Gioco Mooney

- [ ] Pagina `/play` con il gioco adattato da `~/mooney/index.html`
- [ ] Validazione server del punteggio (durata, plausibilità, limite giornaliero)
- [ ] Sezione *Play or Pay* nella pagina di pubblicazione

## Fase 7 — Attività commerciali e tesori

- [ ] Registrazione attività con piano 30 gg / annuale (Stripe test)
- [ ] Scheda con bandiera dedicata, evidenziata come commerciale
- [ ] Tesori: creazione admin/erogatore, riscatto solo in raggio, unico

**Accettazione:** fuori raggio o doppio riscatto → rifiutato.

## Fase 8 — Amministrazione, i18n, PWA

- [ ] `/admin`: settings, categorie, utenti, moderazione notice-and-action, ledger, attività, tesori, report, audit, KPI
- [ ] 9 lingue con next-intl (ar con RTL)
- [ ] Manifest + service worker (PWA)
- [ ] `scripts/backup.sh` (pg_dump) e procedura di ripristino

## Fase 9 — Seed di lancio e KPI

- [ ] Contenuti precaricati distribuiti geograficamente (seed esteso, non insignificanti)
- [ ] Dashboard KPI: utenti attivi, contenuti, Coin, attività, ritorno

## Rischi principali

| Rischio | Mitigazione |
|---|---|
| Tile cartografici gratuiti con limiti | Provider a pagamento in produzione; attribuzione sempre visibile |
| Frode voti/ricompense | Voto univoco per post, età account, limiti giornalieri, ledger idempotente |
| Spoofing GPS sui tesori | Verifica server + raggio + unicità riscatto; da documentare come limite noto |
| Economia non sostenibile | Parametri in `settings`, monitoraggio ledger, nessuna conversione in denaro |
| SMTP non configurato | In dev token nei log; in produzione provider via `SMTP_URL` |
| Stripe non configurato | Percorso primario credito amministrativo; checkout documentato come non verificato |

## Cosa non fare ora

- Niente app native, AR avanzato, occhiali, pipeline AI.
- Niente nuove meccaniche economiche senza autorizzazione.
- Niente commit/push se non richiesto esplicitamente.
