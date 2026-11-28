import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { clientIp, hashPassword, hashToken, hitRateLimit, randomToken, verifyPassword } from "@/lib/auth";
import { getNumberSetting } from "@/lib/settings";

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (!(await hitRateLimit(`resend:${ip}`))) {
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
  if (!email || password.length === 0) {
    return NextResponse.json({ error: "Email e password richieste" }, { status: 400 });
  }

  const user = await queryOne<{ id: number; email_verified_at: Date | null; password_hash: string | null }>(
    "SELECT id, email_verified_at, password_hash FROM users WHERE lower(email) = $1",
    [email],
  );
  const passwordOk = await verifyPassword(password, user?.password_hash ?? null);
  if (!user || !passwordOk || user.email_verified_at) {
    await hashPassword(password);
    return NextResponse.json(
      { error: "Credenziali non valide o email già verificata" },
      { status: 401 },
    );
  }

  const hours = await getNumberSetting("email_verify_hours");
  const token = randomToken();
  try {
    await query(
      `UPDATE auth_tokens SET used_at = now()
       WHERE user_id = $1 AND kind = 'email_verify' AND used_at IS NULL`,
      [user.id],
    );
    await query(
      `INSERT INTO auth_tokens (user_id, kind, token_hash, expires_at)
       VALUES ($1, 'email_verify', $2, now() + ($3 || ' hours')::interval)`,
      [user.id, hashToken(token), String(hours)],
    );
  } catch (err) {
    console.error("[maestro] reinvio verifica:", err);
    return NextResponse.json({ error: "errore database" }, { status: 500 });
  }

  console.log(`[maestro] nuovo token verifica email per ${email}: ${token}`);
  const smtpConfigured = Boolean(process.env.SMTP_URL?.trim());
  return NextResponse.json(
    {
      ok: true,
      verify_token: smtpConfigured ? null : token,
      message: smtpConfigured
        ? "Controlla la tua email per il codice di verifica"
        : "Nuovo codice generato: in sviluppo è riportato qui sotto e nei log del server",
    },
    { status: 201 },
  );
}
