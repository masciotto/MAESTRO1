import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import {
  clearRateLimit,
  clientIp,
  createSession,
  hashPassword,
  hitRateLimit,
  sessionCookie,
  toPublicUser,
  verifyPassword,
  type SessionUser,
} from "@/lib/auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type LoginUser = SessionUser & { password_hash: string | null };

let dummyHashPromise: Promise<string> | null = null;
function dummyHash(): Promise<string> {
  if (!dummyHashPromise) dummyHashPromise = hashPassword("timing-equalizer");
  return dummyHashPromise;
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo JSON non valido" }, { status: 400 });
  }
  const data = (body ?? {}) as Record<string, unknown>;
  const email = String(data.email ?? "").trim().toLowerCase();
  const password = String(data.password ?? "");

  if (!EMAIL_RE.test(email) || password.length === 0 || password.length > 200) {
    return NextResponse.json({ error: "Email o password non validi" }, { status: 400 });
  }

  const ipKey = `login:${ip}`;
  const emailKey = `login:${email}`;
  const ipOk = await hitRateLimit(ipKey);
  const emailOk = await hitRateLimit(emailKey);
  if (!ipOk || !emailOk) {
    return NextResponse.json(
      { error: "Troppi tentativi di accesso: riprova più tardi" },
      { status: 429 },
    );
  }

  const user = await queryOne<LoginUser>(
    `SELECT u.id, u.email, u.nickname, u.role, u.locale, u.status,
            u.anonymous_default, u.email_verified_at, u.password_hash
     FROM users u
     WHERE lower(u.email) = $1`,
    [email],
  );

  const passwordOk = await verifyPassword(password, user?.password_hash ?? null);
  if (!user || !passwordOk) {
    if (!user) await verifyPassword(password, await dummyHash());
    return NextResponse.json({ error: "Email o password non corretti" }, { status: 401 });
  }

  if (user.status !== "active") {
    return NextResponse.json({ error: "Account sospeso o bloccato" }, { status: 403 });
  }

  if (!user.email_verified_at) {
    return NextResponse.json(
      {
        error: "Email non verificata: inserisci il codice ricevuto",
        needs_verification: true,
      },
      { status: 403 },
    );
  }

  clearRateLimit(ipKey);
  clearRateLimit(emailKey);

  const userAgent = request.headers.get("user-agent");
  const session = await createSession(user.id, ip, userAgent);
  const response = NextResponse.json({ ok: true, user: toPublicUser(user) });
  response.headers.set("Set-Cookie", sessionCookie(session.token, session.maxAge));
  return response;
}
