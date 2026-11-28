import "./env";
import { getPool } from "../src/lib/db";

type Category = {
  key: string;
  color: string;
  icon: string;
  label: Record<string, string>;
  description: Record<string, string>;
  sort: number;
};

const CATEGORIES: Category[] = [
  {
    key: "arte",
    color: "#2878D0",
    icon: "image",
    label: { it: "Arte e fotografia", en: "Art and photography" },
    description: {
      it: "Immagini, opere, fotografie, illustrazioni.",
      en: "Images, artworks, photographs, illustrations.",
    },
    sort: 1,
  },
  {
    key: "testi",
    color: "#239B65",
    icon: "message-square",
    label: { it: "Testi e pensieri", en: "Texts and thoughts" },
    description: {
      it: "Opinioni, poesie, domande, racconti.",
      en: "Opinions, poems, questions, stories.",
    },
    sort: 2,
  },
  {
    key: "video",
    color: "#9B59B6",
    icon: "video",
    label: { it: "Video e audio", en: "Video and audio" },
    description: {
      it: "Video, registrazioni, contenuti multimediali.",
      en: "Videos, recordings, multimedia content.",
    },
    sort: 3,
  },
  {
    key: "attivita",
    color: "#E69B27",
    icon: "store",
    label: { it: "Attività commerciali", en: "Businesses" },
    description: {
      it: "Negozi, ristoranti, imprese, servizi.",
      en: "Shops, restaurants, companies, services.",
    },
    sort: 4,
  },
  {
    key: "tesori",
    color: "#D64B4B",
    icon: "gem",
    label: { it: "Tesori", en: "Treasures" },
    description: {
      it: "Ricompense e oggetti digitali geolocalizzati.",
      en: "Rewards and geolocated digital objects.",
    },
    sort: 5,
  },
];

const SETTINGS: Array<{ key: string; value: unknown; description: string }> = [
  { key: "publish_cost_coin", value: 1, description: "Coin spesi per pubblicare" },
  { key: "republish_cost_coin", value: 1, description: "Coin per ripubblicare un contenuto scaduto" },
  { key: "initial_duration_days", value: 30, description: "Durata iniziale di un contenuto" },
  { key: "min_duration_days", value: 3, description: "Durata minima garantita" },
  { key: "max_duration_days", value: 1825, description: "Durata massima (5 anni)" },
  { key: "default_visibility", value: "global", description: "Visibilità predefinita" },
  { key: "proximity_radius_m", value: 500, description: "Raggio prossimità iniziale" },
  { key: "coin_nominal_eur", value: 0.1, description: "Valore nominale di 1 Coin" },
  { key: "business_monthly_eur", value: 1, description: "Scheda commerciale 30 giorni" },
  { key: "business_yearly_eur", value: 10, description: "Scheda commerciale annuale" },
  { key: "life_days_per_10_green", value: 1, description: "Giorni aggiunti ogni 10 verdi" },
  { key: "life_days_per_10_red", value: -1, description: "Giorni persi ogni 10 rossi" },
  { key: "vote_required_to_close", value: true, description: "Voto obbligatorio per chiudere un contenuto" },
  { key: "reward_green_10", value: 1, description: "Coin a 10 verdi" },
  { key: "reward_green_50", value: 3, description: "Coin a 50 verdi" },
  { key: "reward_green_100", value: 5, description: "Coin a 100 verdi" },
  { key: "reward_green_500", value: 15, description: "Coin a 500 verdi" },
  { key: "reward_green_1000", value: 30, description: "Coin a 1000 verdi" },
  { key: "reward_min_account_age_days", value: 1, description: "Età minima account per generare ricompense" },
  { key: "game_daily_coin_limit", value: 50, description: "Coin massimi al giorno dal gioco" },
  { key: "treasure_reroll_on_claim", value: true, description: "Nuovo tesoro dopo ogni riscossione" },
  { key: "session_days", value: 30, description: "Durata della sessione di accesso (giorni)" },
  { key: "email_verify_hours", value: 24, description: "Durata del token di verifica email (ore)" },
  { key: "password_min_length", value: 8, description: "Lunghezza minima della password" },
  { key: "auth_max_attempts", value: 10, description: "Tentativi di accesso ammessi per finestra" },
  { key: "auth_window_minutes", value: 15, description: "Finestra dei tentativi di accesso (minuti)" },
];

type City = { name: string; lat: number; lng: number };

const CITIES: City[] = [
  { name: "Roma", lat: 41.9028, lng: 12.4964 },
  { name: "Milano", lat: 45.4642, lng: 9.19 },
  { name: "Napoli", lat: 40.8518, lng: 14.2681 },
  { name: "Palermo", lat: 38.1157, lng: 13.3615 },
  { name: "Parigi", lat: 48.8566, lng: 2.3522 },
  { name: "Londra", lat: 51.5074, lng: -0.1278 },
  { name: "Berlino", lat: 52.52, lng: 13.405 },
  { name: "Madrid", lat: 40.4168, lng: -3.7038 },
  { name: "Lisbona", lat: 38.7223, lng: -9.1393 },
  { name: "Amsterdam", lat: 52.3676, lng: 4.9041 },
  { name: "Praga", lat: 50.0755, lng: 14.4378 },
  { name: "Vienna", lat: 48.2082, lng: 16.3738 },
  { name: "Atene", lat: 37.9838, lng: 23.7275 },
  { name: "Istanbul", lat: 41.0082, lng: 28.9784 },
  { name: "Mosca", lat: 55.7558, lng: 37.6173 },
  { name: "Reykjavik", lat: 64.1466, lng: -21.9426 },
  { name: "Oslo", lat: 59.9139, lng: 10.7522 },
  { name: "Stoccolma", lat: 59.3293, lng: 18.0686 },
  { name: "New York", lat: 40.7128, lng: -74.006 },
  { name: "Chicago", lat: 41.8781, lng: -87.6298 },
  { name: "Los Angeles", lat: 34.0522, lng: -118.2437 },
  { name: "Toronto", lat: 43.6532, lng: -79.3832 },
  { name: "Vancouver", lat: 49.2827, lng: -123.1207 },
  { name: "Città del Messico", lat: 19.4326, lng: -99.1332 },
  { name: "L'Avana", lat: 23.1136, lng: -82.3666 },
  { name: "Bogotà", lat: 4.711, lng: -74.0721 },
  { name: "Lima", lat: -12.0464, lng: -77.0428 },
  { name: "San Paolo", lat: -23.5505, lng: -46.6333 },
  { name: "Rio de Janeiro", lat: -22.9068, lng: -43.1729 },
  { name: "Buenos Aires", lat: -34.6037, lng: -58.3816 },
  { name: "Santiago del Cile", lat: -33.4489, lng: -70.6693 },
  { name: "Il Cairo", lat: 30.0444, lng: 31.2357 },
  { name: "Casablanca", lat: 33.5731, lng: -7.5898 },
  { name: "Marrakech", lat: 31.6295, lng: -7.9811 },
  { name: "Lagos", lat: 6.5244, lng: 3.3792 },
  { name: "Nairobi", lat: -1.2921, lng: 36.8219 },
  { name: "Città del Capo", lat: -33.9249, lng: 18.4241 },
  { name: "Dubai", lat: 25.2048, lng: 55.2708 },
  { name: "Tel Aviv", lat: 32.0853, lng: 34.7818 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Nuova Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Bangkok", lat: 13.7563, lng: 100.5018 },
  { name: "Singapore", lat: 1.3521, lng: 103.8198 },
  { name: "Pechino", lat: 39.9042, lng: 116.4074 },
  { name: "Shanghai", lat: 31.2304, lng: 121.4737 },
  { name: "Hong Kong", lat: 22.3193, lng: 114.1694 },
  { name: "Tokyo", lat: 35.6762, lng: 139.6503 },
  { name: "Osaka", lat: 34.6937, lng: 135.5023 },
  { name: "Seul", lat: 37.5665, lng: 126.978 },
  { name: "Sydney", lat: -33.8688, lng: 151.2093 },
  { name: "Melbourne", lat: -37.8136, lng: 144.9631 },
  { name: "Auckland", lat: -36.8485, lng: 174.7633 },
];

const BODIES: Record<string, Array<{ title: string; body: string; kind: string }>> = {
  arte: [
    { title: "Luce del mattino", body: "La prima luce sulle case, prima che la città si svegli.", kind: "photo" },
    { title: "Dettaglio", body: "Un dettaglio che nessuno guarda più, ritrovato oggi.", kind: "photo" },
  ],
  testi: [
    { title: "Nota per chi passa", body: "Ogni luogo ha una voce. Qui ho lasciato la mia.", kind: "text" },
    { title: "Domanda aperta", body: "Vi è mai sembrato che questo posto sapesse aspettare?", kind: "text" },
  ],
  video: [
    { title: "Trenta secondi", body: "Un frammento di rumore e movimento.", kind: "video" },
    { title: "Suono di qui", body: "Registrazione ambientale, cuffie consigliate.", kind: "audio" },
  ],
  attivita: [
    { title: "Bottega angolare", body: "Aperto dal mattino, chiuso quando finisce il lavoro.", kind: "info" },
    { title: "Tavolo fuori", body: "Si mangia bene, si paga poco, si resta a lungo.", kind: "info" },
  ],
  tesori: [
    { title: "Segnale", body: "Qualcosa è stato nascosto qui. Chi arriva per primo lo trova.", kind: "info" },
  ],
};

function jitter(seed: number, spread: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return (x - Math.floor(x) - 0.5) * spread;
}

async function main() {
  const pool = getPool();

  await pool.query(
    `INSERT INTO settings (key, value, description)
     VALUES ($1, $2::jsonb, $3)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description`,
    ["seed_version", JSON.stringify(1), "Versione del seed"],
  );

  for (const s of SETTINGS) {
    await pool.query(
      `INSERT INTO settings (key, value, description) VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description`,
      [s.key, JSON.stringify(s.value), s.description],
    );
  }

  for (const c of CATEGORIES) {
    await pool.query(
      `INSERT INTO categories (key, color, icon, label, description, sort)
       VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, $6)
       ON CONFLICT (key) DO UPDATE SET color = EXCLUDED.color, icon = EXCLUDED.icon,
         label = EXCLUDED.label, description = EXCLUDED.description, sort = EXCLUDED.sort`,
      [c.key, c.color, c.icon, JSON.stringify(c.label), JSON.stringify(c.description), c.sort],
    );
  }

  const system = await pool.query<{ id: number }>(
    `INSERT INTO users (email, nickname, email_verified_at, role, locale)
     VALUES ('system@maestro.local', 'Maestro', now(), 'admin', 'it')
     ON CONFLICT DO NOTHING
     RETURNING id`,
  );
  const systemId =
    system.rows[0]?.id ??
    (
      await pool.query<{ id: number }>("SELECT id FROM users WHERE lower(email) = 'system@maestro.local'")
    ).rows[0].id;

  await pool.query(
    `INSERT INTO wallets (user_id, balance) VALUES ($1, 1000) ON CONFLICT (user_id) DO NOTHING`,
    [systemId],
  );

  const categories = await pool.query<{ id: number; key: string }>(
    "SELECT id, key FROM categories ORDER BY sort",
  );
  const catByKey = new Map(categories.rows.map((c) => [c.key, c.id]));
  const catKeys = categories.rows.map((c) => c.key);

  let created = 0;
  let skipped = 0;
  let seedIndex = 0;

  for (const city of CITIES) {
    const count = 2 + (seedIndex % 3);
    for (let i = 0; i < count; i++) {
      const catKey = catKeys[(seedIndex + i) % catKeys.length];
      const options = BODIES[catKey] ?? BODIES.testi;
      const option = options[i % options.length];
      const lat = city.lat + jitter(seedIndex + 1, 0.06);
      const lng = city.lng + jitter(seedIndex + 7, 0.06);
      seedIndex++;

      const result = await pool.query(
        `INSERT INTO posts
           (author_user_id, category_id, kind, title, body, lat, lng, geog,
            visibility, radius_m, cost_coin, status, expires_at, published_at)
         SELECT $1, $2, $3, $4, $5, $6, $7, ST_SetSRID(ST_MakePoint($7, $6), 4326)::geography,
                'global', 500, 0, 'active', now() + ($8 || ' days')::interval, now() - ($9 || ' hours')::interval
         WHERE NOT EXISTS (SELECT 1 FROM posts WHERE title = $4)`,
        [
          systemId,
          catByKey.get(catKey) ?? catByKey.get("testi"),
          option.kind,
          `${city.name} — ${option.title}`,
          option.body,
          lat,
          lng,
          30,
          Math.floor(jitter(seedIndex + 3, 720)) + 360,
        ],
      );
      created += result.rowCount ?? 0;
      if (!result.rowCount) skipped++;
    }
  }

  const totals = await pool.query<{ posts: number; categories: number; settings: number }>(
    `SELECT (SELECT count(*) FROM posts) AS posts,
            (SELECT count(*) FROM categories) AS categories,
            (SELECT count(*) FROM settings) AS settings`,
  );
  console.log(`seed: ${created} contenuti creati, ${skipped} saltati`);
  console.log(totals.rows[0]);
  await pool.end();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
