import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";

export async function GET() {
  try {
    const info = await queryOne<{ postgis: string; posts: number; categories: number }>(
      `SELECT PostGIS_Version() AS postgis,
              (SELECT count(*) FROM posts WHERE status = 'active') AS posts,
              (SELECT count(*) FROM categories WHERE active) AS categories`,
    );
    return NextResponse.json({
      status: "ok",
      version: process.env.npm_package_version ?? "0.1.0",
      database: info,
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "errore sconosciuto" },
      { status: 500 },
    );
  }
}
