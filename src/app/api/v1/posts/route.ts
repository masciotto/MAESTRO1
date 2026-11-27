import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";

const MAX_ROWS = 5000;

type PostRow = {
  id: number;
  lat: number;
  lng: number;
  title: string | null;
  body: string | null;
  kind: string;
  category_key: string;
  color: string;
  green_count: number;
  orange_count: number;
  red_count: number;
  visibility: string;
  radius_m: number;
  is_anonymous: boolean;
  public_nickname: string | null;
  published_at: string;
  expires_at: string;
};

function parseBbox(raw: string | null): [number, number, number, number] | null {
  if (!raw) return null;
  const parts = raw.split(",").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  let [west, south, east, north] = parts;
  west = Math.max(-180, Math.min(180, west));
  east = Math.max(-180, Math.min(180, east));
  south = Math.max(-85, Math.min(85, south));
  north = Math.max(-85, Math.min(85, north));
  if (west > east || south > north) return null;
  return [west, south, east, north];
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const bbox = parseBbox(params.get("bbox"));
  if (!bbox) {
    return NextResponse.json({ error: "bbox non valida" }, { status: 400 });
  }

  const categoryKeys = (params.get("categories") ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  if (categoryKeys.length > 50) {
    return NextResponse.json({ error: "troppe categorie" }, { status: 400 });
  }

  const userLat = Number(params.get("user_lat"));
  const userLng = Number(params.get("user_lng"));
  const hasUserPosition =
    Number.isFinite(userLat) &&
    Number.isFinite(userLng) &&
    Math.abs(userLat) <= 90 &&
    Math.abs(userLng) <= 180;

  const values: unknown[] = [...bbox];
  const conditions: string[] = [
    "p.status = 'active'",
    "p.expires_at > now()",
    "c.active",
    `p.geog::geometry && ST_MakeEnvelope($1, $2, $3, $4, 4326)`,
  ];

  if (hasUserPosition) {
    values.push(userLng, userLat);
    conditions.push(
      `(p.visibility = 'global' OR ST_DWithin(p.geog, ST_SetSRID(ST_MakePoint($6, $5), 4326)::geography, p.radius_m))`,
    );
  } else {
    conditions.push(`p.visibility = 'global'`);
  }

  if (categoryKeys.length > 0) {
    values.push(categoryKeys);
    conditions.push(`c.key = ANY($${values.length}::text[])`);
  }

  const sql = `
    SELECT p.id, p.lat, p.lng, p.title, p.body, p.kind,
           c.key AS category_key, c.color,
           p.green_count, p.orange_count, p.red_count,
           p.visibility, p.radius_m, p.is_anonymous, p.public_nickname,
           p.published_at, p.expires_at
    FROM posts p
    JOIN categories c ON c.id = p.category_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY p.published_at DESC
    LIMIT ${MAX_ROWS}
  `;

  try {
    const rows = await query<PostRow>(sql, values);
    return NextResponse.json(
      { posts: rows, truncated: rows.length >= MAX_ROWS },
      { headers: { "Cache-Control": "public, max-age=5" } },
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "errore database" },
      { status: 500 },
    );
  }
}
