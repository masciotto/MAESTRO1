import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getSessionUser, toPublicUser, type SessionUser } from "@/lib/auth";

const NICKNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,22}$/u;

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  );
}

export async function PATCH(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Accesso richiesto" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corpo JSON non valido" }, { status: 400 });
  }
  const data = (body ?? {}) as Record<string, unknown>;

  const sets: string[] = [];
  const values: unknown[] = [];

  if ("nickname" in data) {
    const raw = String(data.nickname ?? "").trim();
    const nickname = raw === "" ? null : raw;
    if (nickname !== null && !NICKNAME_RE.test(nickname)) {
      return NextResponse.json(
        { error: "Nickname non valido: 3-24 caratteri, lettere, numeri, spazio, punto, trattino" },
        { status: 400 },
      );
    }
    values.push(nickname);
    sets.push(`nickname = $${values.length}`);
  }

  if ("anonymous_default" in data) {
    if (typeof data.anonymous_default !== "boolean") {
      return NextResponse.json({ error: "anonymous_default non è un booleano" }, { status: 400 });
    }
    values.push(data.anonymous_default);
    sets.push(`anonymous_default = $${values.length}`);
  }

  if (sets.length === 0) {
    return NextResponse.json({ error: "Nessun campo da aggiornare" }, { status: 400 });
  }

  values.push(user.id);
  try {
    await query(
      `UPDATE users SET ${sets.join(", ")}, updated_at = now() WHERE id = $${values.length}`,
      values,
    );
  } catch (err) {
    if (isUniqueViolation(err)) {
      return NextResponse.json({ error: "Nickname già in uso" }, { status: 409 });
    }
    console.error("[maestro] aggiornamento account:", err);
    return NextResponse.json({ error: "errore database" }, { status: 500 });
  }

  const updated = await queryOne<SessionUser>(
    `SELECT u.id, u.email, u.nickname, u.role, u.locale, u.status,
            u.anonymous_default, u.email_verified_at
     FROM users u WHERE u.id = $1`,
    [user.id],
  );
  if (!updated) {
    return NextResponse.json({ error: "utente non trovato" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, user: toPublicUser(updated) });
}
