-- 0001_init.sql — schema base MAESTRO (PostgreSQL + PostGIS)

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE settings (
  key         text PRIMARY KEY,
  value       jsonb NOT NULL,
  description text,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  updated_by  bigint
);

CREATE TABLE users (
  id                 bigserial PRIMARY KEY,
  email              text NOT NULL,
  password_hash      text,
  email_verified_at  timestamptz,
  nickname           text,
  anonymous_default  boolean NOT NULL DEFAULT false,
  role               text NOT NULL DEFAULT 'user' CHECK (role IN ('user','moderator','admin')),
  locale             text NOT NULL DEFAULT 'it',
  status             text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','banned')),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_idx ON users (lower(email));
CREATE UNIQUE INDEX users_nickname_lower_idx ON users (lower(nickname)) WHERE nickname IS NOT NULL;

CREATE TABLE auth_tokens (
  id         bigserial PRIMARY KEY,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('email_verify','password_reset')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_tokens_user_idx ON auth_tokens (user_id, kind);

CREATE TABLE sessions (
  token_hash  text PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip_hash     text,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expires_idx ON sessions (expires_at);

CREATE TABLE categories (
  id          smallserial PRIMARY KEY,
  key         text NOT NULL UNIQUE,
  color       text NOT NULL,
  icon        text NOT NULL DEFAULT 'map-pin',
  label       jsonb NOT NULL DEFAULT '{}'::jsonb,
  description jsonb NOT NULL DEFAULT '{}'::jsonb,
  active      boolean NOT NULL DEFAULT true,
  sort        smallint NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE posts (
  id              bigserial PRIMARY KEY,
  author_user_id  bigint REFERENCES users(id) ON DELETE SET NULL,
  category_id     smallint NOT NULL REFERENCES categories(id),
  kind            text NOT NULL CHECK (kind IN ('text','photo','video','audio','multimedia','ar','info')),
  title           text,
  body            text,
  lat             double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng             double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  geog            geography(Point,4326) NOT NULL,
  visibility      text NOT NULL DEFAULT 'global' CHECK (visibility IN ('global','proximity')),
  radius_m        integer NOT NULL DEFAULT 500 CHECK (radius_m > 0),
  cost_coin       integer NOT NULL DEFAULT 1 CHECK (cost_coin >= 0),
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','archived','removed')),
  is_anonymous    boolean NOT NULL DEFAULT false,
  public_nickname text,
  publish_count   integer NOT NULL DEFAULT 1,
  green_count     integer NOT NULL DEFAULT 0,
  orange_count    integer NOT NULL DEFAULT 0,
  red_count       integer NOT NULL DEFAULT 0,
  published_at    timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > published_at)
);
CREATE INDEX posts_geog_idx ON posts USING GIST (geog);
CREATE INDEX posts_status_expires_idx ON posts (status, expires_at);
CREATE INDEX posts_category_idx ON posts (category_id);
CREATE INDEX posts_author_idx ON posts (author_user_id);
CREATE INDEX posts_published_idx ON posts (published_at DESC);

CREATE TABLE post_media (
  id         bigserial PRIMARY KEY,
  post_id    bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  url        text NOT NULL,
  mime       text NOT NULL,
  bytes      integer NOT NULL DEFAULT 0,
  width      integer,
  height     integer,
  duration_s double precision,
  alt        text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX post_media_post_idx ON post_media (post_id);

CREATE TABLE post_votes (
  post_id    bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vote       text NOT NULL CHECK (vote IN ('green','orange','red')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, user_id)
);
CREATE INDEX post_votes_user_idx ON post_votes (user_id);

CREATE TABLE post_lifecycle_events (
  id                bigserial PRIMARY KEY,
  post_id           bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  delta_days        integer NOT NULL,
  reason            text NOT NULL,
  source            text NOT NULL CHECK (source IN ('publish','vote_batch','threshold','republish','admin')),
  green_total       integer NOT NULL DEFAULT 0,
  red_total         integer NOT NULL DEFAULT 0,
  expires_at_after  timestamptz NOT NULL,
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX post_lifecycle_post_idx ON post_lifecycle_events (post_id, created_at DESC);

CREATE TABLE rewards (
  id         bigserial PRIMARY KEY,
  post_id    bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    bigint REFERENCES users(id) ON DELETE SET NULL,
  threshold  integer NOT NULL,
  coin       integer NOT NULL CHECK (coin > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, threshold)
);
CREATE INDEX rewards_user_idx ON rewards (user_id);

CREATE TABLE wallets (
  user_id    bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance    bigint NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE coin_ledger (
  id               bigserial PRIMARY KEY,
  user_id          bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount           bigint NOT NULL,
  balance_after    bigint NOT NULL CHECK (balance_after >= 0),
  reason           text NOT NULL,
  ref_type         text,
  ref_id           text,
  actor_user_id    bigint REFERENCES users(id) ON DELETE SET NULL,
  idempotency_key  text UNIQUE,
  meta             jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX coin_ledger_user_idx ON coin_ledger (user_id, created_at DESC);
CREATE INDEX coin_ledger_reason_idx ON coin_ledger (reason);

CREATE TABLE businesses (
  id              bigserial PRIMARY KEY,
  owner_user_id   bigint REFERENCES users(id) ON DELETE SET NULL,
  name            text NOT NULL,
  category        text NOT NULL,
  address         text,
  lat             double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng             double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  geog            geography(Point,4326) NOT NULL,
  description     text,
  photos          jsonb NOT NULL DEFAULT '[]'::jsonb,
  website         text,
  phone           text,
  hours           jsonb NOT NULL DEFAULT '{}'::jsonb,
  booking_url     text,
  plan            text NOT NULL CHECK (plan IN ('monthly','yearly')),
  price_paid_eur  numeric(8,2) NOT NULL DEFAULT 0,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','expired','removed')),
  started_at      timestamptz,
  expires_at      timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX businesses_geog_idx ON businesses USING GIST (geog);
CREATE INDEX businesses_status_idx ON businesses (status, expires_at);

CREATE TABLE treasures (
  id           bigserial PRIMARY KEY,
  business_id  bigint REFERENCES businesses(id) ON DELETE SET NULL,
  kind         text NOT NULL DEFAULT 'global' CHECK (kind IN ('global','business')),
  rarity       text NOT NULL DEFAULT 'common' CHECK (rarity IN ('common','rare','legendary')),
  coin         integer NOT NULL CHECK (coin > 0),
  lat          double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng          double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  geog         geography(Point,4326) NOT NULL,
  radius_m     integer NOT NULL DEFAULT 50 CHECK (radius_m > 0),
  status       text NOT NULL DEFAULT 'active' CHECK (status IN ('active','claimed','disabled','expired')),
  placed_by    bigint REFERENCES users(id) ON DELETE SET NULL,
  expires_at   timestamptz,
  claimed_at   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX treasures_geog_idx ON treasures USING GIST (geog);
CREATE INDEX treasures_status_idx ON treasures (status);

CREATE TABLE treasure_claims (
  treasure_id bigint PRIMARY KEY REFERENCES treasures(id) ON DELETE CASCADE,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  distance_m  double precision NOT NULL,
  ip_hash     text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX treasure_claims_user_idx ON treasure_claims (user_id);

CREATE TABLE game_sessions (
  id              bigserial PRIMARY KEY,
  user_id         bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score           integer NOT NULL DEFAULT 0,
  level           integer NOT NULL DEFAULT 0,
  coins_awarded   integer NOT NULL DEFAULT 0,
  duration_ms     integer,
  fingerprint     text,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','valid','rejected')),
  reject_reason   text,
  started_at      timestamptz,
  ended_at        timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX game_sessions_user_idx ON game_sessions (user_id, created_at DESC);

CREATE TABLE moderation_reports (
  id               bigserial PRIMARY KEY,
  target_type      text NOT NULL CHECK (target_type IN ('post','business','user','treasure')),
  target_id        bigint NOT NULL,
  reporter_user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  reason           text NOT NULL,
  details          text,
  status           text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','upheld','rejected')),
  decision_note    text,
  reviewed_by      bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  reviewed_at      timestamptz
);
CREATE INDEX moderation_reports_status_idx ON moderation_reports (status, created_at DESC);

CREATE TABLE audit_logs (
  id            bigserial PRIMARY KEY,
  actor_user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  action        text NOT NULL,
  entity        text,
  entity_id     text,
  before        jsonb,
  after         jsonb,
  ip_hash       text,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity, entity_id);
CREATE INDEX audit_logs_created_idx ON audit_logs (created_at DESC);
