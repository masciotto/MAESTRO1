# MAESTRO — Analisi tecnica e Roadmap

**Data:** 19 ottobre 2026
**Repository analizzato:** `/home/ciccino/Progetti/MAESTRO`
**Branch/commit:** `main` / `ef1c3f9` — “Ancoraggio avanzato per i contenuti (Hybrid-ready)”
**Stato:** prototipo web funzionante solo in parte, in fase di transizione SQLite → PostgreSQL

---

## 1. Verdetto in breve

La visione di MAESTRO è realizzabile, ma **non tutta insieme e non al 100% con la sola geolocalizzazione**.

Il punto critico non è l’AI generativa: quella è già disponibile e relativamente economica. I due problemi veri sono:

1. **L’ancoraggio spaziale persistente** (far coincidere un punto del mondo reale con un punto digitale, per tutti gli utenti e per tutte le sessioni).
2. **L’ecosistema degli occhiali AR**, ancora frammentato e con capacità molto diverse tra loro.

La strada corretta è:

> **prima telefono → poi ancoraggio VPS/scan → poi 3D animato → infine occhiali.**

Non consiglio di partire dagli occhiali: oggi il 90% del valore si può già costruire e validare su smartphone, dove ARCore/ARKit offrono SLAM, depth e geolocalizzazione. Gli occhiali vanno trattati come **un secondo client**, non come il primo.

Inoltre, “localizzazione efficace al 100%” non è un obiettivo ingegneristico misurabile. Va sostituito con obiettivi verificabili, ad esempio:

- errore di posizionamento **p95 < 0,30 m** nelle aree mappate con VPS;
- errore **p95 < 2–3 m** nelle aree senza VPS, con fallback GPS/bussola;
- **> 95%** di successo di localizzazione in condizioni normali;
- degrado controllato e trasparente quando la localizzazione è incerta.

---

## 2. Cosa ho trovato nel progetto

### 2.1 Struttura attuale

```text
MAESTRO/
├── frontend/
│   ├── index.html          # mappa Leaflet + form creazione
│   ├── js/app.js           # logica mappa, CRUD, viewer, AR model-viewer
│   └── css/style.css
├── backend/
│   ├── src/server.js       # Express
│   ├── src/routes/
│   │   ├── artworks.js
│   │   ├── contents.js
│   │   └── upload.js
│   ├── src/db/database.js  # pool PostgreSQL
│   ├── maestro.db          # SQLite con 10 contents e 1 artwork
│   └── uploads/            # immagini locali
├── index.html / app.js     # vecchio prototipo, non servito
├── Dragon_Animation_Flying.usdz
└── backup/
```

### 2.2 Cosa funziona già

- Mappa Leaflet con ricerca luoghi tramite Nominatim.
- Selezione di un punto sulla mappa.
- Creazione di contenuti di tipo testo, poesia, immagine, video, PDF, YouTube, link e AR/3D.
- Upload di file locali fino a 100 MB.
- API REST per opere e contenuti, con ricerca per prossimità tramite formula di Haversine.
- Sblocco dei contenuti in base alla distanza (`activation_radius`, default 80 m).
- Visualizzazione 3D/AR nel browser tramite `model-viewer` con fallback Quick Look su iPhone.
- Campi già presenti nel database per un ancoraggio più avanzato: `heading`, `pitch`, `roll`, `horizontal_accuracy`, `vertical_accuracy`, `anchor_type`, `anchor_data`, `scale`, `rotation_x/y/z`.

### 2.3 Problemi bloccanti o critici

| # | Problema | Impatto | Riferimento |
|---|---|---|---|
| 1 | Il backend usa `pg` ma il database presente è SQLite; `DATABASE_URL` non è configurata e il modulo `pg` non è installato | Il server non parte | `backend/src/db/database.js:1-4` |
| 2 | Migrazione SQLite → PostgreSQL incompleta | Dati e codice disallineati | `backend/maestro.db`, `database.js` |
| 3 | Nessuna autenticazione | Chiunque può pubblicare, cancellare o abusare delle API | tutte le route |
| 4 | Nessuna quota “3 creazioni gratuite” | Requisito di prodotto non implementato | assente |
| 5 | Nessun sistema di moderazione | Contenuti illegali/offensivi pubblicabili subito | assente |
| 6 | Sblocco per prossimità solo lato client | Facilmente aggirabile; nessuna verifica server-side | `frontend/js/app.js:533`, `570` |
| 7 | Ancoraggio solo `gps` con latitudine/longitudine e altitudine 0 | Non c’è vera orientazione, piano murario o persistenza precisa | `frontend/js/app.js:263-264` |
| 8 | Campi `heading/pitch/roll/scale/rotation` presenti ma non usati dal frontend | Ancoraggio “hybrid-ready” solo sulla carta | `frontend/js/app.js`, API |
| 9 | `nearby` carica tutta la tabella e filtra in JavaScript | Non scala oltre poche migliaia di contenuti | `backend/src/routes/contents.js` |
| 10 | Upload locali, MIME dichiarato dal client, nessun antivirus/validazione reale | Rischio sicurezza e costi di storage | `backend/src/routes/upload.js` |
| 11 | `cors()` aperto, nessun rate limit, nessun helmet, nessuna allowlist | Superficie d’attacco ampia | `backend/src/server.js` |
| 12 | Nessun test, CI, migrazione versionata o observability | Regressioni facili, deploy rischioso | assente |
| 13 | Nessun client mobile/occhiali | La visione AR reale non è ancora iniziata | assente |
| 14 | Nessuna pipeline AI | La parte creativa è manuale (upload di file) | assente |
| 15 | Nessun GDPR/privacy/termini/notice-and-action | Pubblicazione globale non legalmente sostenibile | assente |

### 2.4 Valutazione del prototipo

Il prototipo è un buon **proof of concept web** per la scoperta e la pubblicazione di contenuti geolocalizzati. Non è ancora un’app AR: la parte “AR” è delegata al browser (`model-viewer`) e non c’è un’ancora persistente condivisa tra utenti.

La distanza tra il prototipo e la visione è stimabile in:

- **MVP mobile AR**: 2–4 mesi con 2–3 persone;
- **ancoraggio preciso + 3D animato**: altri 3–6 mesi;
- **occhiali e scala globale**: altri 6–18 mesi.

Con una persona sola, moltiplicare per 2–3.

---

## 3. Fattibilità per capacità

| Capacità | Fattibilità | Difficoltà | Note |
|---|---|---|---|
| Generazione AI di un disegno 2D da testo | Alta | Bassa | API mature (Flux, SDXL, Imagen, GPT Image, ecc.) |
| Generazione 3D da immagine/testo | Media-alta | Media | Qualità variabile; serve pulizia, retopology, LOD |
| Animazione di personaggi | Media | Media-alta | Auto-rig e motion preset; la qualità va validata |
| Fisica della palla che rimbalza | Alta | Bassa-media | Simulata su piani/mesh ricostruiti, non sul mondo reale |
| Geolocalizzazione “sei vicino” | Alta | Bassa | Precisione tipica 5–20 m, peggiore in centri urbani |
| Ancoraggio preciso su un muro | Media | Alta | Richiede VPS e/o scansione locale del muro |
| Occlusione e illuminazione realistiche | Media | Media-alta | Dipende da depth/LiDAR e dal device |
| App AR mobile | Alta | Media | Unity + AR Foundation oppure ARCore/ARKit nativi |
| Supporto occhiali AR | Media-bassa | Alta | SDK e formati diversi; molti display sono 2D monoculari |
| Scala globale con 3 creazioni gratuite | Media | Media-alta | Costi AI/storage/CDN, abusi, moderazione, legal |

### Cosa significa “ancoraggio esatto”

Una coordinata GPS è un punto sulla superficie terrestre. Per mettere un disegno **su una parete** servono invece:

- posizione 3D (lat, lng, quota);
- orientamento 6DoF (posizione + rotazione);
- normale del piano della parete;
- scala;
- sistema di riferimento condiviso tra creatore e spettatore;
- un metodo per ritrovare quel punto quando la scena cambia (luce, auto, persone, stagioni).

La geolocalizzazione da sola non basta. Serve una combinazione di:

1. **GPS differenziale/RTK o GNSS ad alta precisione** (raro su telefoni consumer);
2. **SLAM visuale-inerziale** per il tracking locale;
3. **VPS (Visual Positioning System)** per allineare il device a una mappa 3D del luogo;
4. **scansione locale del muro** per la precisione centimetrica e per l’occlusione;
5. **fallback** GPS + bussola + guida visiva quando il VPS non è disponibile.

La soluzione più robusta per MAESTRO è **ibrida**:

- VPS globale per la posizione grossolana;
- mappa locale del muro (scan del creatore) per l’allineamento fine;
- hit-test/depth del dispositivo per l’ultimo aggiustamento;
- interfaccia che mostra all’utente il livello di confidenza.

---

## 4. Architettura target

```text
                         ┌──────────────────────────────┐
                         │        CLIENT AR             │
                         │  telefono / occhiali / web    │
                         │  SLAM + camera + IMU + GPS    │
                         └──────────────┬───────────────┘
                                        │ HTTPS / WebSocket
                         ┌──────────────▼───────────────┐
                         │        API GATEWAY            │
                         │ auth, rate limit, validazione │
                         └──────┬───────┬───────┬────────┘
                                │       │       │
              ┌─────────────────▼─┐ ┌───▼────┐ ┌▼──────────────┐
              │  CONTENT SERVICE  │ │ QUOTA  │ │ MODERATION    │
              │  opere, stati,    │ │ LEDGER │ │ report, policy│
              │  pubblicazione    │ │ 3 free │ │ notice/action │
              └────────┬──────────┘ └────────┘ └───────────────┘
                       │
        ┌──────────────┼───────────────────┐
        │              │                   │
┌───────▼──────┐ ┌─────▼──────────┐ ┌──────▼──────────────┐
│ ANCHOR       │ │ ASSET PIPELINE │ │ AI ORCHESTRATOR     │
│ SERVICE      │ │ GLB/USDZ, LOD, │ │ image / 3D / rig /  │
│ VPS + scan   │ │ KTX2, Draco    │ │ animation / relight │
└───────┬──────┘ └─────┬──────────┘ └──────┬──────────────┘
        │              │                   │
┌───────▼──────┐ ┌─────▼──────────┐ ┌──────▼──────────────┐
│ PostGIS/H3   │ │ S3/R2 + CDN    │ │ Job Queue (Redis/   │
│ spatial index│ │ signed uploads │ │ SQS) + workers      │
└──────────────┘ └────────────────┘ └─────────────────────┘
```

### Stack consigliato

- **Mobile AR:** Unity 6 + AR Foundation (ARCore/ARKit), oppure nativo se il team lo preferisce. Unity riduce il time-to-market e facilita gli adapter per occhiali.
- **Web:** l’attuale frontend resta come discovery/creazione desktop e fallback WebXR. `model-viewer` va bene per anteprime, non per ancoraggio persistente.
- **Backend:** Node.js/TypeScript con Express o NestJS, validazione Zod, auth Supabase/Clerk/Auth0.
- **Database:** PostgreSQL + PostGIS. H3 o S2 per ricerca “nearby” efficiente.
- **Storage/CDN:** S3/R2 + Cloudflare CDN; upload firmati; immagini/modelli serviti con cache.
- **Job queue:** BullMQ/Redis o SQS per generazione AI asincrona.
- **Osservabilità:** Sentry, OpenTelemetry, log strutturati, metriche di localizzazione.

### Perché PostGIS

L’attuale ricerca per prossimità calcola Haversine su tutte le righe. Con 10 contenuti va bene; con 100.000 no. PostGIS permette query del tipo:

```sql
SELECT *
FROM contents
WHERE ST_DWithin(
  geography,
  ST_MakePoint(:lng, :lat)::geography,
  :radius_meters
)
ORDER BY geography <-> ST_MakePoint(:lng, :lat)::geography
LIMIT 50;
```

---

## 5. Modello dati per l’ancoraggio

Il database attuale ha già alcuni campi utili, ma vanno normalizzati e usati davvero. Propongo una tabella `anchors` separata dai contenuti, perché un contenuto può avere più ancore (es. una per la parete, una per il pallone).

```json
{
  "id": "anc_01J...",
  "content_id": "cnt_01J...",
  "anchor_type": "vps",
  "provider": "niantic_spatial",
  "provider_site_id": "site_...",
  "provider_anchor_id": "anchor_...",
  "latitude": 41.902812,
  "longitude": 12.496358,
  "altitude_wgs84": 18.42,
  "orientation_eus": { "x": 0.0, "y": 0.0, "z": 0.0, "w": 1.0 },
  "heading_deg": 132.5,
  "pitch_deg": 0.0,
  "roll_deg": 0.0,
  "surface_normal": { "x": 0.0, "y": 0.0, "z": 1.0 },
  "surface_width_m": 3.2,
  "surface_height_m": 2.4,
  "scale": 1.0,
  "accuracy_horizontal_m": 0.12,
  "accuracy_vertical_m": 0.20,
  "localization_confidence": 0.87,
  "scan_id": "scan_01J...",
  "fallback": {
    "gps_radius_m": 25,
    "compass_heading_deg": 130,
    "image_hint_url": "https://cdn.../hint.jpg"
  },
  "created_at": "2026-10-19T10:00:00Z"
}
```

Regole importanti:

- `anchor_type` deve essere un enum: `gps`, `vps`, `local_scan`, `cloud_anchor`, `marker`.
- La quota di accuratezza è un **dato del sistema**, non una promessa: mostrarLa all’utente.
- Ogni ancora deve avere un **fallback** e un’immagine di riferimento per il riallineamento.
- Le trasformazioni (posizione, rotazione, scala) vanno versionate: se si ricalcola l’ancora, i contenuti pubblicati non devono “saltare”.

---

## 6. Pipeline AI

### 6.1 Flusso creativo

```text
Prompt + foto del luogo
        │
        ▼
1. Generazione 2D (Flux/SDXL/Imagen/GPT Image)
        │
        ▼
2. Selezione, inpainting, rimozione sfondo, correzione stile
        │
        ▼
3. Scelta: 2D su piano (billboard) oppure 2.5D oppure 3D
        │
        ├── 2D/2.5D: texture + normal map + alpha → GLB semplice
        │
        └── 3D: image-to-3D (Meshy/Tripo/Hunyuan3D/Hyper3D)
                   │
                   ▼
              auto-rig + animazione (preset o motion generation)
                   │
                   ▼
4. Ottimizzazione: decimation, UV, PBR, KTX2, Draco/meshopt, LOD
        │
        ▼
5. Export GLB + USDZ + thumbnail + metadati
        │
        ▼
6. Moderazione automatica + review umana (prima pubblicazione)
        │
        ▼
7. Pubblicazione e CDN
```

### 6.2 Scelte pragmatiche

- **Per il disegno sul muro**, partire da un **piano 2D allineato alla parete** è molto più economico e realistico di un modello 3D completo. Un bambino disegnato su un muro non ha bisogno di essere un personaggio 3D; il pallone sì.
- **Il pallone** può essere un GLB animato con fisica precalcolata o simulata in tempo reale su piani ricostruiti. “Va davvero in strada” significa che è allineato alla strada e interagisce con la geometria ricostruita, non che modifica il mondo reale.
- **Realismo**: luce ambientale stimata dal device, shadow catcher, PBR, corrispondenza colore con la foto del creatore. L’AI può correggere, ma la resa finale dipende dal renderer AR.
- **Animazione**: usare preset (idle, salto, rimbalzo) per l’MVP; motion generation solo in fase 2.
- **Costi**: la generazione 3D è l’anello più costoso e lento. Per le 3 creazioni gratuite conviene limitare il 3D o richiedere un premio/credito.

### 6.3 Anatomia del prompt

Un buon prompt per MAESTRO non è solo “un bambino che tira un pallone”. Deve includere:

- stile artistico;
- punto di vista (frontale rispetto al muro);
- proporzioni e scala;
- sfondo trasparente o contestualizzato;
- illuminazione coerente;
- parti animate separate (bambino, pallone);
- vincoli di sicurezza e policy.

---

## 7. Roadmap

Le durate sono indicative per un team di 2–4 persone con esperienza AR. Con una persona sola vanno riviste al rialzo.

### Fase 0 — Recupero e fondamenta (2–4 settimane)

**Obiettivo:** rendere il progetto avviabile, sicuro e pronto a evolvere.

- Scegliere definitivamente il database: **PostgreSQL + PostGIS** per produzione, SQLite solo per test locali.
- Sostituire `backend/src/db/database.js` con un’astrazione che supporti entrambi, oppure eliminare SQLite e migrare i 10 contenuti.
- Aggiungere `.env.example`, `DATABASE_URL`, Docker Compose per Postgres.
- Introdurre migrazioni versionate (Prisma, Drizzle, Knex o SQL puro).
- Aggiungere auth (es. Supabase/Clerk), ruoli e profili creatore.
- Aggiungere quota server-side: 3 creazioni gratuite per account, con ledger e audit.
- Aggiungere moderazione: stati `draft`, `processing`, `review`, `published`, `rejected`, `removed`.
- Spostare lo sblocco per prossimità lato server (non fidarsi del client).
- Rafforzare upload: URL firmati, validazione MIME reale, limite dimensione, scansione, immagini derivate.
- Aggiungere rate limit, CORS allowlist, helmet, validazione Zod.
- CI minima: lint, typecheck, test, build.
- Deploy staging con HTTPS.

**Uscita:** backend avviabile, dati migrati, auth e quota funzionanti, deploy staging, documentazione API.

**Nota:** questa fase va fatta prima di qualsiasi AI o AR. Senza fondamenta, ogni feature successiva amplifica il debito tecnico.

### Fase 1 — MVP mobile geo-AR (8–12 settimane)

**Obiettivo:** un utente crea un’opera 2D in un punto e un altro utente la vede avvicinandosi, su smartphone.

**Creazione**

- App mobile (Unity + AR Foundation o nativo).
- Mappa per scegliere il luogo; GPS ad alta precisione; bussola.
- Sessione AR: hit-test sul muro, definizione del piano, scala e rotazione.
- Prompt testuale + eventuale foto.
- Generazione AI 2D asincrona con anteprima e una revisione.
- Pubblicazione con moderazione.
- Quota 3 creazioni gratuite.

**Fruizione**

- Ricerca contenuti vicini con PostGIS.
- Sblocco per prossimità.
- Localizzazione: GPS + bussola + SLAM locale.
- Rendering del piano 2D ancorato al muro, con fallback.
- Visualizzazione del pallone come GLB animato semplice.
- Segnalazione contenuti e rimozione.

**Fuori scope in questa fase**

- Ancoraggio persistente tra sessioni e utenti senza VPS.
- Occlusione perfetta.
- 3D generato automaticamente di alta qualità.
- Occhiali.

**Criteri di uscita**

- 50–100 utenti di test in una città.
- Almeno 100 opere create.
- Errore di posizionamento p95 < 2 m in spazi aperti.
- Generazione 2D < 60 s.
- Crash-free > 99%.
- Moderazione < 24 h.

### Fase 2 — Ancoraggio preciso e 3D animato (3–6 mesi)

**Obiettivo:** l’opera resta esattamente dove è stata creata, anche dopo giorni e da utenti diversi.

- Integrare un provider VPS:
  - **ARCore Geospatial API** per copertura globale basata su Street View;
  - **Niantic Spatial VPS** per precisione centimetrica in siti mappati e per VPS privati;
  - alternative: MultiSet, Immersal, Snap City Scale.
- Introdurre il **flusso di scansione del creatore**:
  - video/foto del muro e dell’intorno;
  - upload;
  - creazione di un sito VPS privato o di una mappa locale;
  - calcolo dell’ancora e validazione.
- Implementare l’ancoraggio ibrido: VPS grossolano + mappa locale fine + hit-test/depth.
- Aggiungere ri-localizzazione, drift mitigation e hint visivi.
- Pipeline AI 3D:
  - image-to-3D;
  - auto-rig;
  - animazione;
  - ottimizzazione e conversione GLB/USDZ;
  - LOD e compressione.
- Occlusione con depth/mesh; ombre e luce ambientale.
- Fisica del pallone su piani/mesh ricostruiti.
- Versionamento delle opere e possibilità di correzione senza rompere l’ancora.
- Dashboard creatore, analytics, moderazione più robusta.

**Criteri di uscita**

- p95 < 0,30 m nei siti VPS mappati.
- > 80% di successo di localizzazione al primo tentativo.
- Asset < 5 MB, caricamento < 3 s su rete mobile.
- 3D generato con revisione umana e tasso di accettazione > 70%.
- Rollback e ri-pubblicazione senza perdita dell’ancora.

### Fase 3 — Occhiali e scala (6–12 mesi)

**Obiettivo:** portare MAESTRO sugli occhiali e reggere la crescita globale.

- **Adapter per occhiali**, in ordine di maturità:
  - Android XR (Google/Samsung/XREAL);
  - Snap Specs / Lens Studio;
  - visionOS;
  - Meta Ray-Ban Display: attenzione, è un display monoculare 2D; supporta Web Apps HTML/CSS/JS con sensori e GPS, ma non va confuso con AR 6DoF con occlusione. Per questo device va progettata un’esperienza semplificata (overlay, guida, companion app).
- SDK/astrazione comune per le ancore, così il backend non dipende da un singolo vendor.
- Streaming/LOD per occhiali con GPU e batteria limitate.
- Scoperta sociale: mappa, trend, profili creatore, remix.
- Monetizzazione: crediti extra oltre le 3 gratuite, pacchetti creator, partnership con città/musei/turismo.
- Moderazione su scala, notice-and-action, appelli.
- Privacy: volti, targhe, interni, luoghi sensibili; blurring e geofencing.
- Anti-abuso: device attestation, verifica account, rate limit, revisione delle 3 gratuite.
- Osservabilità e cost control.

**Criteri di uscita**

- 100.000 utenti attivi mensili (o obiettivo concordato).
- Costo per creazione sotto controllo.
- Localizzazione stabile su almeno due famiglie di device.
- Tasso di rimozione contenuti e tempi di risposta conformi.
- Retention e creazioni per utente in crescita.

### Fase 4 — “World layer” (12–24 mesi)

**Obiettivo:** MAESTRO diventa un livello persistente e condiviso del mondo reale.

- Rete di mappatura proprietaria o crowd-sourced.
- Mesh semantica e comprensione della scena.
- Multiplayer e contenuti persistenti in tempo reale.
- API per terze parti.
- Partnership con città, operatori turistici, brand.
- Eventuale hardware o accordi con produttori di occhiali.

---

## 8. Backlog immediato (prossime 2 settimane)

1. **Ripristinare il backend**
   - Scegliere Postgres + PostGIS.
   - Aggiungere `.env.example`, Docker Compose, migrazione dei 10 contenuti SQLite.
   - Verificare `npm install` e avvio server.
   - File: `backend/src/db/database.js`, `backend/package.json`.

2. **Schema dati v2**
   - `users`, `creators`, `contents`, `anchors`, `assets`, `creation_quota`, `moderation_actions`, `reports`.
   - Indici PostGIS e H3.
   - Stati di pubblicazione e versioning.

3. **Auth e quota**
   - Login, profilo, 3 creazioni gratuite, ledger.
   - Blocco server-side delle creazioni oltre quota.

4. **API v2**
   - Validazione Zod, paginazione, errori coerenti, OpenAPI.
   - `GET /api/v2/contents/nearby` con PostGIS.
   - `POST /api/v2/contents` con ancora e asset.

5. **Upload sicuri**
   - Signed URL, MIME sniffing, limiti, scansione, conversione immagini.
   - CDN per la lettura.

6. **Moderazione minima**
   - Filtro automatico su testo/immagini.
   - Coda di review.
   - Segnalazioni e rimozione.

7. **Servizio AI asincrono**
   - `POST /api/v2/generations` → job.
   - Provider abstraction (immagine, 3D, animazione).
   - Stato, callback, retry, cost tracking.

8. **Ancore**
   - Implementare il modello `anchors`.
   - Salvare e usare `heading`, `pitch`, `roll`, `scale`, `rotation`.
   - Fallback GPS + bussola.
   - Interfaccia astratta per VPS.

9. **Client mobile**
   - Skeleton Unity/AR Foundation.
   - Mappa, sessione AR, hit-test, rendering di un GLB di prova.
   - Login e chiamata API.

10. **Qualità**
    - Test unitari per API e geometria.
    - CI, staging, Sentry, metriche.
    - Privacy policy, termini, policy contenuti.

---

## 9. Rischi principali e mitigazioni

| Rischio | Probabilità | Impatto | Mitigazione |
|---|---|---|---|
| GPS impreciso in centri urbani | Alta | Alto | VPS, scan locale, fallback, UI di confidenza |
| VPS non copre il luogo | Alta | Alto | Scan del creatore, siti privati, fallback GPS |
| Drift dell’ancora tra sessioni | Alta | Alto | Ri-localizzazione, drift mitigation, hint visivi |
| Scena che cambia (auto, persone, stagioni) | Alta | Medio | Ancore su feature stabili, scan aggiornabili, review |
| Occlusione imperfetta | Media | Medio | Depth/LiDAR, mesh, shadow catcher, limiti dichiarati |
| Qualità AI 3D deludente | Alta | Medio | 2D/2.5D prima, revisione umana, preset, provider fallback |
| Costi AI fuori controllo | Media | Alto | Quote, cache, provider economici, 3D solo su richiesta |
| Abuso delle 3 creazioni gratuite | Alta | Medio | Auth, device attestation, rate limit, moderazione |
| Contenuti illegali/offensivi | Media | Alto | Moderazione pre-pubblicazione, report, rimozione rapida |
| Privacy (volti, targhe, interni) | Alta | Alto | Blurring, geofencing, policy, consenso |
| Proprietà del muro/edificio | Media | Alto | Termini, segnalazione proprietario, rimozione |
| Frammentazione occhiali | Alta | Alto | Mobile first, adapter, esperienze semplificate |
| Batteria/termica degli occhiali | Alta | Medio | LOD, streaming, rendering leggero |
| Sicurezza stradale | Media | Alto | Modalità creazione da fermo, audio/haptic, no uso while walking |
| Dipendenza da un vendor VPS | Media | Alto | Astrazione provider, dati di ancoraggio proprietari |
| Scala database/storage | Media | Medio | PostGIS/H3, CDN, LOD, quota, caching |

---

## 10. KPI e criteri di accettazione

### Localizzazione

- Errore p50 e p95 in aree VPS.
- Errore p50 e p95 in aree GPS-only.
- Tasso di successo al primo tentativo.
- Tempo medio di localizzazione.
- Percentuale di sessioni con confidenza bassa.
- Drift dopo 1, 5, 30 minuti.

### Contenuti e AI

- Tempo di generazione per tipo.
- Tasso di successo della generazione.
- Costo medio per creazione.
- Dimensione media asset.
- Tempo di caricamento su 4G.
- Tasso di accettazione dopo revisione.
- Numero di revisioni per opera.

### Prodotto

- Utenti che creano almeno un’opera.
- Creazioni per utente.
- Tasso di pubblicazione.
- Retention D7/D30.
- Visualizzazioni per opera.
- Segnalazioni per 1.000 opere.

### Affidabilità

- Crash-free sessions.
- Uptime API.
- Latenza p95 API.
- Error rate upload/generazione.

---

## 11. Economia delle 3 creazioni gratuite

Ordini di grandezza indicativi, da validare con i provider scelti:

| Voce | Costo stimato | Note |
|---|---|---|
| Immagine 2D | 0,01–0,10 € | Dipende da modello e risoluzione |
| 3D base | 0,10–2,00 € | Meshy/Tripo/Hyper3D; qualità e tempo variabili |
| Rig + animazione | 0,05–0,50 € | Preset o auto-rig |
| Moderazione | 0,001–0,01 € | API o review umana |
| Storage + CDN | 0,01–0,10 €/mese per opera | Cresce con visualizzazioni |
| VPS | per richiesta | Da negoziare; impatta sulla localizzazione |

**Regola consigliata:** le 3 creazioni gratuite includono **immagine 2D + un tentativo di generazione + una revisione**. Il 3D animato è un credito extra, un premio, o un piano a pagamento. Altrimenti il costo per utente gratuito può superare il valore.

**Anti-abuso:** senza auth e device attestation, le 3 creazioni gratuite diventano infinite in pochi minuti.

---

## 12. Cosa non fare ora

- Non costruire una mappa VPS proprietaria globale: usa un provider e costruisci solo il livello di astrazione.
- Non partire dagli occhiali: parti dal telefono.
- Non generare 3D completo per ogni opera: parti da 2D/2.5D.
- Non promettere “100% precisione”: prometti accuratezza misurata, fallback e trasparenza.
- Non pubblicare senza moderazione: il rischio legale e reputazionale è troppo alto.
- Non usare il client per applicare le regole di sblocco: devono essere server-side.
- Non ignorare la proprietà intellettuale e la privacy delle persone riprese.

---

## 13. Decisioni da prendere subito

1. **Primo target:** iPhone, Android o entrambi? Consiglio: Android + ARCore Geospatial per l’MVP, iOS subito dopo.
2. **Tipo di opera iniziale:** disegno 2D su muro o personaggio 3D? Consiglio: 2D/2.5D.
3. **Città pilota:** una città con buona copertura VPS o con possibilità di scansionare i luoghi. Consiglio: una città, non “tutto il mondo” subito.
4. **Team e budget:** 2–4 persone e 6–12 mesi per un MVP credibile.
5. **Policy contenuti:** cosa è consentito, cosa viene rimosso, chi decide, in quanto tempo.
6. **Modello economico:** 3 gratuite per sempre o 3 gratuite al mese? Consiglio: 3 lifetime per account, con crediti extra.

---

## 14. Prossimo passo concreto

La prima settimana va dedicata alla **Fase 0**: ripristinare il backend, scegliere Postgres/PostGIS, aggiungere auth e quota, e mettere in piedi uno staging. Solo dopo ha senso scrivere la prima riga di AR.

In parallelo, va fatto un **test di fattibilità sul campo** in una piazza o strada della città pilota:

1. scansionare il muro con Scaniverse o simile;
2. creare un sito VPS privato (Niantic Spatial) o usare ARCore Geospatial;
3. posizionare un oggetto di prova;
4. misurare l’errore a 1, 5, 20 metri e dopo 24 ore;
5. ripetere con luce diversa e con persone che passano.

Questo test, più di qualsiasi documento, dirà se l’ancoraggio è sufficiente per la visione di MAESTRO.

---

## 15. Sintesi finale

**Sì, MAESTRO è realizzabile.** La parte AI è la più semplice; la parte difficile è l’ancoraggio persistente e la frammentazione degli occhiali.

La strada consigliata è:

```text
Fase 0: fondamenta
   ↓
Fase 1: MVP mobile geo-AR (2D + prossimità)
   ↓
Fase 2: VPS + scan locale + 3D animato
   ↓
Fase 3: occhiali + scala + moderazione
   ↓
Fase 4: world layer
```

Il successo non dipende dal “fare tutto”, ma dal **ridurre l’incertezza dell’ancoraggio** il prima possibile, con un test sul campo e con metriche chiare. Se l’ancoraggio funziona, il resto è ingegneria e prodotto. Se non funziona, nessuna quantità di AI può salvare l’esperienza.
