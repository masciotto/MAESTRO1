import { NextRequest, NextResponse } from "next/server";
import { queryOne, withTransaction } from "@/lib/db";
import {
  clientIp,
  createSession,
  hashToken,
  hitRateLimit,
  sessionCookie,
} from "@/lib/auth";

type TokenRow = {
  id: number;
  user_id: number;
  expires_at: Date;
  used_at: Date | null;
};

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (!(await hitRateLimit(`verify:${ip}`))) {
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
  const token = String((body as Record<string, unknown> | null)?.token ?? "").trim();
  if (!token) {
    return NextResponse.json({ error: "Token mancante" }, { status: 400 });
  }

  const row = await queryOne<TokenRow>(
    `SELECT id, user_id, expires_at, used_at
     FROM auth_tokens
     WHERE token_hash = $1 AND kind = 'email_verify'`,
    [hashToken(token)],
  );
  if (!row || row.used_at || row.expires_at.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "Codice non valido o scaduto" },
      { status: 400 },
    );
  }

  try {
    await withTransaction(async (client) => {
      await client.query("UPDATE auth_tokens SET used_at = now() WHERE id = $1", [row.id]);
      await client.query(
        `UPDATE auth_tokens SET used_at = now()
         WHERE user_id = $1 AND kind = 'email_verify' AND used_at IS NULL`,
        [row.user_id],
      );
      await client.query(
        `UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), updated_at = now()
         WHERE id = $1`,
        [row.user_id],
      );
    });
  } catch (err) {
    console.error("[maestro] verifica email:", err);
    return NextResponse.json({ error: "errore database" }, { status: 500 });
  }

  const userAgent = request.headers.get("user-agent");
  const session = await createSession(row.user_id, ip, userAgent);
  const response = NextResponse.json({ ok: true, email_verified: true });
  response.headers.set("Set-Cookie", sessionCookie(session.token, session.maxAge));
  return response;
}
