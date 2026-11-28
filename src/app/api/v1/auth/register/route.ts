import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { clientIp, hashPassword, hashToken, hitRateLimit, randomToken } from "@/lib/auth";
import { getNumberSetting } from "@/lib/settings";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NICKNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,22}$/u;

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  );
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (!(await hitRateLimit(`register:${ip}`))) {
    return NextResponse.json(
      { error: "Troppi tentativi: riprova più tardi" },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo JSON non valido" }, { status: 400 });
  }

  const data = (body ?? {}) as Record<string, unknown>;
  const email = String(data.email ?? "").trim().toLowerCase();
  const password = String(data.password ?? "");
  const nicknameRaw = String(data.nickname ?? "").trim();
  const anonymousDefault = data.anonymous_default === true;

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Indirizzo email non valido" }, { status: 400 });
  }
  const minLength = await getNumberSetting("password_min_length");
  if (password.length < minLength || password.length > 200) {
    return NextResponse.json(
      { error: `La password deve avere almeno ${minLength} caratteri` },
      { status: 400 },
    );
  }
  const nickname = nicknameRaw === "" ? null : nicknameRaw;
  if (nickname !== null && !NICKNAME_RE.test(nickname)) {
    return NextResponse.json(
      { error: "Nickname non valido: 3-24 caratteri, lettere, numeri, spazio, punto, trattino" },
      { status: 400 },
    );
  }

  const passwordHash = await hashPassword(password);
  let userId: number;
  try {
    const rows = await query<{ id: number }>(
      `INSERT INTO users (email, password_hash, nickname, anonymous_default)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [email, passwordHash, nickname, anonymousDefault],
    );
    userId = rows[0].id;
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json(
        { error: "Email o nickname già registrati" },
        { status: 409 },
      );
    }
    console.error("[maestro] registro utente:", err);
    return NextResponse.json({ error: "errore database" }, { status: 500 });
  }

  await query("INSERT INTO wallets (user_id, balance) VALUES ($1, 0) ON CONFLICT DO NOTHING", [
    userId,
  ]);

  const hours = await getNumberSetting("email_verify_hours");
  const token = randomToken();
  await query(
    `INSERT INTO auth_tokens (user_id, kind, token_hash, expires_at)
     VALUES ($1, 'email_verify', $2, now() + ($3 || ' hours')::interval)`,
    [userId, hashToken(token), String(hours)],
  );

  console.log(`[maestro] token verifica email per ${email}: ${token}`);

  const smtpConfigured = Boolean(process.env.SMTP_URL?.trim());
  return NextResponse.json(
    {
      ok: true,
      needs_verification: true,
      verify_token: smtpConfigured ? null : token,
      message: smtpConfigured
        ? "Controlla la tua email per il codice di verifica"
        : "Codice di verifica generato: in sviluppo è riportato qui sotto e nei log del server",
    },
    { status: 201 },
  );
}
