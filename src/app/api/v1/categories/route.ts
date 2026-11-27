import { NextResponse } from "next/server";
import { query } from "@/lib/db";

type CategoryRow = {
  key: string;
  color: string;
  icon: string;
  label: Record<string, string>;
  description: Record<string, string>;
  sort: number;
};

export async function GET() {
  try {
    const rows = await query<CategoryRow>(
      `SELECT key, color, icon, label, description, sort
       FROM categories
       WHERE active
       ORDER BY sort, id`,
    );
    return NextResponse.json(
      { categories: rows },
      { headers: { "Cache-Control": "public, max-age=60" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "errore database" },
      { status: 500 },
    );
  }
}
