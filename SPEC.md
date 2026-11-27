# MAESTRO — Specifica di prodotto

> Documento di riferimento per sviluppo e validazione della MVP.
> Sostituisce la vecchia visione AR descritta in `legacy/ROADMAP-AR-visione-precedente.md`.
> Le decisioni della sezione 18 della guida originale sono già integrate (vedi §19).

**MAESTRO — The World Is Your Canvas.**
Un mondo digitale geolocalizzato nel quale i contenuti nascono, crescono, muoiono o diventano immortali.

---

## 1. Visione e identità

MAESTRO è una piattaforma digitale geolocalizzata, accessibile da smartphone, tablet e computer, nella quale chiunque può pubblicare contenuti (foto, PDF, video, musica, A/R, testi) associandoli a una posizione geografica.

Non è un social network: è un metaverso, uno spazio libero. Non si basa su follower, amicizie, condivisioni o algoritmi.

**Principio fondamentale:** ogni persona può lasciare una traccia nel mondo. Ogni traccia ha un costo, una posizione e una durata. La comunità contribuisce a determinarne la sopravvivenza.

## 2. La schermata principale: la mappa mondiale

`REQUISITO FONDAMENTALE MVP`

All'apertura l'utente trova **il pianeta**: una mappa mondiale interattiva, chiara, navigabile, con le bandiere già visibili. Non una homepage, non un feed, non una schermata pubblicitaria, non un intro obbligatorio.

Elementi richiesti:

1. Visualizzazione iniziale dell'intero pianeta.
2. Bandiere geolocalizzate che identificano la presenza di contenuti.
3. Colore della bandiera determinato dalla tipologia del contenuto (mai dal gradimento).
4. Zoom progressivo fino alla singola posizione.
5. Esplorazione di qualsiasi continente e città.
6. Apertura del contenuto selezionando la bandiera.
7. Ricerca di città e luoghi.
8. Pulsante per tornare alla propria posizione.
9. Indicatore del saldo Coin.
10. Accesso rapido alla pubblicazione e al gioco.
11. Filtri per colore di bandiera: selezionando una tipologia le altre vengono nascoste.
12. Quando più contenuti cadono nella stessa area: indicatore numerico di aggregazione, che si scompone in bandiere singole all'aumentare dello zoom.
13. Tema **chiaro e scuro** commutabile dall'interfaccia.

### Sistema delle bandiere — legenda iniziale

| Colore | Categoria | Contenuto |
|---|---|---|
| Blu `#2878D0` | Arte e fotografia | Immagini, opere, fotografie, illustrazioni |
| Verde `#239B65` | Testi e pensieri | Opinioni, poesie, domande, racconti |
| Viola `#9B59B6` | Video e audio | Video, registrazioni, contenuti multimediali |
| Arancione `#E69B27` | Attività commerciali | Negozi, ristoranti, imprese, servizi |
| Rosso `#D64B4B` | Tesori | Ricompense e oggetti digitali geolocalizzati |

Le categorie sono **configurabili dall'amministratore senza modificare l'architettura** (tabella `categories`).

**Regola:** la bandiera identifica il contenuto, il semaforo identifica il gradimento. Sono due informazioni completamente indipendenti.

## 3. Pubblicazione dei contenuti

Qualsiasi utente registrato può creare un contenuto.

Tipologie: testo, fotografia, video, audio, multimediale, A/R, informazione geolocalizzata.

| Parametro | Descrizione |
|---|---|
| ID | Identificativo univoco |
| Autore | Utente proprietario (o autore anonimo) |
| Categoria | Determina il colore della bandiera |
| Contenuto | Testo o file multimediale |
| Coordinate | Latitudine e longitudine |
| Visibilità | Globale oppure prossimità |
| Costo | 1 Coin iniziale (configurabile) |
| Creazione | Data e ora |
| Durata iniziale | 30 giorni (configurabile) |
| Voti | Verde, arancione, rosso |
| Vita residua | Calcolata dinamicamente |
| Stato | Attivo, scaduto, archiviato |

### Visibilità geografica

- **Globale:** visibile a chiunque, da qualsiasi luogo.
- **Prossimità:** visibile solo entro un raggio configurabile (default 500 m). Il controllo è lato server (`ST_DWithin`); la posizione dichiarata dal client non è una prova attendibile e va trattata di conseguenza.

La posizione pubblicata è scelta dall'utente sulla mappa e non deve coincidere con la sua posizione reale.

## 4. Il sistema del semaforo

Ogni contenuto, per essere chiuso e continuare la navigazione, deve essere votato tramite un pop-up con tre pulsanti:

- **VERDE** `#188A50` — Mi piace
- **ARANCIONE** `#DB942B` — Così così
- **ROSSO** `#C84444` — Non mi piace

Regole:

- Un solo voto per utente per contenuto (`UNIQUE(post_id, user_id)`).
- L'utente può cambiarlo: si conserva solo l'ultimo voto.
- I risultati sono pubblici e mostrati accanto al contenuto: es. 120 verdi, 40 arancioni, 20 rossi (totale 180 votanti).
- Il voto è una preferenza personale, non una verifica di veridicità.
- Parametro `vote_required_to_close` (default `true`): se falso, il voto resta suggerito ma non bloccante.

## 5. Il ciclo di vita dei contenuti

Ogni contenuto nasce con durata 30 giorni, modificata dai voti.

| Evento | Effetto |
|---|---:|
| Pubblicazione | +30 giorni |
| Ogni 10 verdi | +1 giorno |
| Ogni 10 rossi | −1 giorno |
| Arancione | nessuna modifica |
| Soglie speciali | bonus di longevità configurabili |

Per evitare manipolazioni: i calcoli sono fatti sulla distribuzione dei voti distinti, con limiti giornalieri e durata minima garantita (`min_duration_days`) e massima (`max_duration_days`).

Evoluzione tipica (soglie configurabili): 30 giorni → 100 giorni → 1 anno → immortalità (5 anni / permanente).

Un contenuto scaduto scompare dalla mappa attiva ma resta nell'archivio del proprietario; può essere ripubblicato pagando nuovamente.

## 6. Economia: Coin Maestro (Mooney)

Valore nominale di riferimento: **1 Coin = 0,10 €** (prima di commissioni e imposte).

| Pacchetto | Prezzo |
|---|---:|
| 10 Coin | 1,49 € |
| 50 Coin | 5,99 € |
| 100 Coin | 9,99 € |
| 500 Coin | 39,99 € |
| 1.000 Coin | 69,99 € |

Pacchetti proposti, da validare.

### Come ottenere Coin

1. Acquisto diretto (Stripe, test mode nella MVP).
2. Minigioco Mooney.
3. Ricompense per contenuti apprezzati.
4. Caccia al tesoro.
5. Iniziative speciali / credito amministrativo.

### Come spendere Coin

1. Pubblicare un contenuto: 1 Coin.
2. Ripubblicare un contenuto scaduto: 1 Coin.
3. Contenuti multimediali speciali: costo configurabile.
4. Funzionalità aggiuntive.

### Ricompense per i contenuti

| Voti verdi validi | Ricompensa |
|---:|---:|
| 10 | 1 Coin |
| 50 | 3 Coin |
| 100 | 5 Coin |
| 500 | 15 Coin |
| 1.000 | 30 Coin |

Ogni soglia viene premiata una sola volta (`UNIQUE(post_id, threshold)`). I voti devono provenire da utenti distinti e validi, con limiti antifrode.

**Vincolo:** i Coin non sono convertibili in denaro né in oggetti fisici. La distribuzione deve essere sostenibile e monitorata.

## 7. Il minigioco Mooney

https://mooney-ia19.onrender.com/ — originale in `legacy`/esterno, sorgente di riferimento `~/mooney/index.html`.

Requisiti: partite da 1–3 minuti, comandi touch e mouse, difficoltà progressiva, punteggio, ricompense in Coin, limite giornaliero configurabile, registrazione delle partite, protezione da punteggi manipolati.

La ricompensa dipende da prestazione e completamento, non da meccanismi casuali assimilabili a gioco d'azzardo.

Integrazione in MAESTRO:

- pagina `/play` autenticata, punteggio validato lato server (durata minima, plausibilità del punteggio, limite giornaliero `game_daily_coin_limit`);
- nella pagina "Pubblica un contenuto", sezione finale **Play or Pay**: *Play Mooney* per guadagnare Coin, *Pay* per acquistarli.

## 8. Attività commerciali geolocalizzate

Un esercizio commerciale si registra sulla mappa pagando un prezzo simbolico.

| Servizio | Prezzo |
|---|---:|
| Scheda commerciale 30 giorni | 1 € |
| Scheda commerciale annuale | 10 € |
| Contenuto aggiuntivo | 1 Coin |
| Pacchetto 100 Coin + scheda annuale | 9,99 € |

Scheda: nome, categoria, indirizzo, coordinate, descrizione, fotografie, sito, contatti, orari, eventuale link di prenotazione.

La bandiera delle attività è dedicata e distinguibile; la scheda dichiara esplicitamente di essere commerciale. Il pagamento **non** garantisce posizione privilegiata.

### Tesori commerciali

Un esercente può attivare un tesoro presso la propria attività (es. 50 Coin): l'utente deve recarsi fisicamente nel locale per sbloccarlo; l'esercente può aggiungere un premio fisico (es. un caffè).

## 9. Caccia al tesoro mondiale

1. Tesori digitali collocati in diverse città.
2. Ogni tesoro contiene una quantità di Coin.
3. Visibili sulla mappa.
4. Sblocco solo raggiungendo fisicamente la posizione (verifica server con raggio).
5. Tesoro disattivato dopo il riscatto.
6. Ne viene attivato un altro in un'altra località.

| Tipo | Coin |
|---|---:|
| Comune | 10 |
| Raro | 50 |
| Leggendario | 100 |

Impedire riscossioni multiple, spoofing GPS e abusi. L'amministratore crea, modifica, disattiva e sposta i tesori. I tesori vanno collocati in luoghi pubblici e sicuri.

## 10. Comunicazione e lancio

Strategia senza dipendere dalla pubblicità sui social: comunicati stampa internazionali, utenti coinvolti in anticipo in diverse città, contenuti geolocalizzati già presenti al lancio, collaborazione con attività commerciali, caccia al tesoro mondiale, distribuzione promozionale di Coin.

Prima del lancio la mappa va **riempita parzialmente** (seed geograficamente distribuito) così il primo utente non trova un pianeta vuoto. Obiettivo: offrire subito qualcosa da scoprire, senza creare migliaia di contenuti insignificanti.

## 11. Architettura tecnica

Applicazione web responsive installabile come PWA. Niente applicazioni native nella prima versione.

| Componente | Tecnologia |
|---|---|
| Frontend | Next.js (App Router) + TypeScript |
| UI | Tailwind CSS |
| Mappa | MapLibre GL JS |
| Cartografia | Dev: OSM standard (chiaro) + Esri Dark Gray (scuro), nessuna chiave. Produzione: provider a pagamento (deciso in fase 5/8) |
| Backend | Route handler Next.js `/api/v1/*` |
| Database | PostgreSQL + PostGIS |
| Autenticazione | Self-hosted (email + password, verifica via token) |
| File multimediali | Storage locale con interfaccia S3-compatible |
| Pagamenti | Stripe in test mode + crediti amministrativi |
| i18n | next-intl (it, en, fr, es, zh, de, ja, ar, ru) |

### Moduli

- **Frontend:** mappa · pubblicazioni · profilo · gioco · tesori · schede commerciali · admin
- **API:** autenticazione · pubblicazioni · voti · durata · ricompense · pagamenti
- **Database:** utenti, post, coordinate, voti, Coin
- **Media:** foto, audio, video
- **Game engine:** partite e ricompense
- **Wallet:** transazioni e saldo

### Tabelle principali

`users`, `auth_tokens`, `sessions`, `settings`, `categories`, `posts`, `post_media`, `post_votes`, `post_lifecycle_events`, `rewards`, `wallets`, `coin_ledger`, `businesses`, `treasures`, `treasure_claims`, `game_sessions`, `moderation_reports`, `audit_logs`.

### Regole tecniche obbligatorie

- Ogni transazione Coin è registrata in `coin_ledger`, con `balance_after` e `idempotency_key`.
- Il saldo non è modificabile dal client.
- Le operazioni economiche sono atomiche (transazione SQL).
- Un utente non può votare più volte lo stesso post.
- Le ricompense non vengono attribuite due volte per la stessa soglia.
- Le coordinate sono indicizzate geograficamente (GiST su `geog`).
- I contenuti scaduti vengono gestiti da un job lato server.
- Multilingua fin dall'inizio.
- Pannello amministrativo con tutte le sezioni, monitoraggio di ogni gioco, pubblicazione e movimento Coin.
- Backup e recupero dati (`scripts/backup.sh`).
- Nessun contenuto rimosso automaticamente: la moderazione è notice-and-action (`moderation_reports` → revisione umana → `audit_logs`).

## 12. Parametri configurabili

Nessun valore economico o temporale scritto nel codice: tutto vive nella tabella `settings`, editabile dall'amministratore.

| Parametro | Valore iniziale |
|---|---:|
| Costo pubblicazione | 1 Coin |
| Costo ripubblicazione | 1 Coin |
| Durata iniziale | 30 giorni |
| Durata minima | 3 giorni |
| Visibilità | Globale |
| Raggio prossimità | 500 metri |
| Valore nominale Coin | 0,10 € |
| Scheda commerciale mensile | 1 € |
| Scheda commerciale annuale | 10 € |
| Bonus 10 verdi | 1 Coin |
| Bonus 50 verdi | 3 Coin |
| Bonus 100 verdi | 5 Coin |
| Bonus 500 verdi | 15 Coin |
| Bonus 1.000 verdi | 30 Coin |
| Giorni per 10 verdi | +1 |
| Giorni per 10 rossi | −1 |
| Voto obbligatorio per chiudere | sì |
| Limite giornaliero Coin dal gioco | 50 |
| Età minima account per ricompense | 1 giorno |

## 13. Profilo e account

- Registrazione con **verifica email**.
- Nickname opzionale: un account può restare anonimo e **pubblicare in forma anonima** (la piattaforma espone solo il nickname, mai l'email).
- Area personale: mie pubblicazioni, voti ricevuti, saldo Coin, registro transazioni, contenuti scaduti.

## 14. Criteri di accettazione MVP

- [ ] All'apertura si vede subito la mappa mondiale con le bandiere.
- [ ] Zoom su una città e apertura di un contenuto.
- [ ] Filtri per colore di bandiera.
- [ ] Registrazione con verifica email e nickname anonimo.
- [ ] Pubblicazione a costo di Coin con ledger corretto.
- [ ] Semaforo obbligatorio alla chiusura, un voto per utente.
- [ ] La durata cambia in base ai voti; i contenuti scaduti scompaiono.
- [ ] Acquisto Coin (test) e ricompense per soglie, una volta sola.
- [ ] Minigioco che accredita Coin entro il limite giornaliero.
- [ ] Un'attività commerciale può registrarsi e pagare.
- [ ] Tesori riscattabili solo in prossimità, una sola volta.
- [ ] Contenuti scaduti scompaiono dalla mappa attiva.
- [ ] Pannello amministrativo operativo.
- [ ] Interfaccia responsive su smartphone e desktop.
- [ ] Funzioni essenziali in it, en, fr, es, zh, de, ja, ar, ru.

## 15. Obiettivo commerciale e KPI

Ricavi: vendita Coin · registrazione attività commerciali · funzionalità a pagamento · servizi per attività e organizzatori.

Indicatori: utenti attivi, contenuti pubblicati, distribuzione geografica, Coin acquistati/distribuiti/consumati, tasso di ritorno, attività registrate e rinnovi, percentuale di contenuti che raggiungono 100/500/1.000 verdi.

Obiettivo: non semplici download, ma un'economia in cui utenti e attività commerciali abbiano interesse a partecipare.

## 16. Regole operative di sviluppo

1. La mappa mondiale viene sviluppata per prima.
2. Poi pubblicazioni, economia, semaforo, gioco, attività commerciali, tesori.
3. Nessuna funzionalità avanzata prima che il flusso principale sia stabile.
4. Le funzioni incomplete vengono dichiarate tali: mai simulare.
5. Nessuna nuova meccanica economica senza autorizzazione.
6. Verifica sempre delle operazioni critiche: pagamenti, wallet, votazioni, ricompense, scadenze.
7. Risultato atteso: una MVP realmente utilizzabile, non una dimostrazione grafica.

## 17. Fuori perimetro MVP

Ancoraggio AR preciso, occhiali, pipeline AI, app native, profilo aziendale multi-utente. La visione AR precedente è conservata in `legacy/ROADMAP-AR-visione-precedente.md` e potrà rientrare come tipologia di contenuto (`kind = 'ar'`).

## 18. Decisioni aperte note

- Provider tile a pagamento per la produzione (limiti dei tile gratuiti).
- SMTP per la verifica email in produzione.
- Prezzo simbolico definitivo della registrazione commerciale (1 € / 10 € proposti).
- Soglie di longevità definitive (100 giorni, 1 anno, immortalità).

## 19. Decisioni fissate (sezione 18 della guida)

1. **Aspetto della mappa:** chiara e scura, entrambe disponibili e commutabili dall'interfaccia (tema condiviso con l'app).
2. **Forma delle bandiere:** bandiere colorate secondo la categoria (colori della legenda §2).
3. **Registrazione attività commerciali:** sia 30 giorni (1 €) sia annuale (10 €).
