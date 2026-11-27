# MAESTRO — Roadmap

> La specifica di prodotto è in `SPEC.md`. Questo file traccia le fasi, lo stato e i rischi.
> La vecchia roadmap AR è in `legacy/ROADMAP-AR-visione-precedente.md` (fuori perimetro MVP).

Ultimo aggiornamento: 27 novembre 2026.

## Stato

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Fondamenta: repo, stack, DB, documenti | **completata** |
| 1 | Mappa mondiale con bandiere | **completata** |
| 2 | Autenticazione e account | da fare |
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

- [ ] Registrazione email+password con token di verifica (in dev: token nei log)
- [ ] Login/logout, sessione cookie httpOnly
- [ ] Nickname anonimo, pubblicazione anonima
- [ ] Area `/account`: pubblicazioni, voti ricevuti, saldo, ledger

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
