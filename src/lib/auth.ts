import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { query, queryOne } from "./db";
import { getNumberSetting } from "./settings";

function scryptAsync(password: string, salt: Buffer, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keylen, (err, derived) => {
      if (err) reject(err);
      else resolve(derived);
    });
  });
}

export const SESSION_COOKIE = "maestro_session";
const SESSION_SECRET = process.env.SESSION_SECRET ?? "maestro-dev-secret";
const SCRYPT_KEY_LEN = 64;
const LAST_SEEN_THROTTLE_MS = 5 * 60_000;

export type SessionUser = {
  id: number;
  email: string;
  nickname: string | null;
  role: string;
  locale: string;
  status: string;
  anonymous_default: boolean;
  email_verified_at: string | null;
};

const PUBLIC_USER_COLUMNS = `u.id, u.email, u.nickname, u.role, u.locale, u.status,
       u.anonymous_default, u.email_verified_at`;

export type PublicUser = {
  id: number;
  email: string;
  nickname: string | null;
  role: string;
  locale: string;
  anonymous_default: boolean;
  email_verified: boolean;
};

export function toPublicUser(user: SessionUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    role: user.role,
    locale: user.locale,
    anonymous_default: user.anonymous_default,
    email_verified: user.email_verified_at !== null,
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, SCRYPT_KEY_LEN);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(
  password: string,
  stored: string | null,
): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "base64");
  const expected = Buffer.from(parts[2], "base64");
  if (salt.length === 0 || expected.length === 0) return false;
  const actual = await scryptAsync(password, salt, expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function hashIp(ip: string): string {
  return createHash("sha256").update(`${SESSION_SECRET}|${ip}`).digest("hex");
}

export async function createSession(
  userId: number,
  ip: string | null,
  userAgent: string | null,
): Promise<{ token: string; maxAge: number }> {
  const days = await getNumberSetting("session_days");
  const token = randomToken();
  const maxAge = Math.max(1, Math.floor(days * 86_400));
  await query(
    `INSERT INTO sessions (token_hash, user_id, ip_hash, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, now() + ($5 || ' days')::interval)`,
    [
      hashToken(token),
      userId,
      ip ? hashIp(ip) : null,
      userAgent ? userAgent.slice(0, 300) : null,
      String(days),
    ],
  );
  await query("DELETE FROM sessions WHERE expires_at < now()");
  return { token, maxAge };
}

export async function destroySession(token: string | null): Promise<void> {
  if (!token) return;
  await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = hashToken(token);
  const user = await queryOne<SessionUser>(
    `SELECT ${PUBLIC_USER_COLUMNS}
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash],
  );
  if (!user) return null;
  await query(
    `UPDATE sessions SET last_seen_at = now()
     WHERE token_hash = $1 AND last_seen_at < now() - ($2 || ' milliseconds')::interval`,
    [tokenHash, String(LAST_SEEN_THROTTLE_MS)],
  );
  return user;
}

export function sessionCookie(token: string, maxAge: number): string {
  const secure = (process.env.APP_URL ?? "").startsWith("https://") ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookie(): string {
  const secure = (process.env.APP_URL ?? "").startsWith("https://") ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

const attempts = new Map<string, { count: number; resetAt: number }>();

export async function hitRateLimit(key: string): Promise<boolean> {
  const max = await getNumberSetting("auth_max_attempts");
  const windowMinutes = await getNumberSetting("auth_window_minutes");
  const now = Date.now();
  if (attempts.size > 5_000) {
    for (const [k, v] of attempts) if (v.resetAt <= now) attempts.delete(k);
  }
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + windowMinutes * 60_000 });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

export function clearRateLimit(key: string): void {
  attempts.delete(key);
}
