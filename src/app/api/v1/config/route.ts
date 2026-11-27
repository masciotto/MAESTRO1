import { NextResponse } from "next/server";

const FALLBACK_LIGHT = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const FALLBACK_DARK =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";

export async function GET() {
  const clean = (url: string | undefined, fallback: string) =>
    (url?.trim() || fallback).replace("{r}", "");

  return NextResponse.json(
    {
      app: "MAESTRO",
      tiles: {
        light: clean(process.env.MAP_TILE_LIGHT, FALLBACK_LIGHT),
        dark: clean(process.env.MAP_TILE_DARK, FALLBACK_DARK),
      },
      attribution:
        "© OpenStreetMap contributors · basemap scuro © Esri, HERE, Garmin, FAO, NOAA, USGS",
      features: {
        publish: "fase3",
        voting: "fase4",
        wallet: "fase5",
        game: "fase6",
        businesses: "fase7",
        admin: "fase8",
      },
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
