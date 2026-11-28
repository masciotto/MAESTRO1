import { NextResponse } from "next/server";
import { getSessionUser, toPublicUser } from "@/lib/auth";

export const instant = false;

export async function GET() {
  try {
    const user = await getSessionUser();
    return NextResponse.json(
      { user: user ? toPublicUser(user) : null },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (!message.includes("prerender")) console.error("[maestro] sessione:", err);
    return NextResponse.json({ user: null }, { headers: { "Cache-Control": "no-store" } });
  }
}
