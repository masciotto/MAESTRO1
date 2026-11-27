export type Category = {
  key: string;
  color: string;
  icon: string;
  label: Record<string, string>;
  description: Record<string, string>;
  sort: number;
};

export type Post = {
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

export type Place = {
  lat: number;
  lng: number;
  name: string;
};

export type MapConfig = {
  app: string;
  tiles: { light: string; dark: string };
  attribution: string;
};

export type Theme = "light" | "dark";

export function buildStyle(tileUrl: string, attribution: string) {
  return {
    version: 8 as const,
    sources: {
      basemap: {
        type: "raster" as const,
        tiles: [tileUrl],
        tileSize: 256,
        attribution,
      },
    },
    layers: [{ id: "basemap", type: "raster" as const, source: "basemap" }],
  };
}

export function flagHtml(color: string, selected: boolean): string {
  const scale = selected ? 1.25 : 1;
  return `<svg width="26" height="34" viewBox="0 0 26 34" xmlns="http://www.w3.org/2000/svg" style="transform:scale(${scale});transform-origin:bottom center;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45));cursor:pointer">
    <ellipse cx="12" cy="31" rx="5.5" ry="2.4" fill="rgba(0,0,0,.35)"/>
    <rect x="11" y="4" width="2.2" height="27" rx="1.1" fill="#e8e8e8" stroke="rgba(0,0,0,.35)" stroke-width="0.5"/>
    <path d="M13.2 4.6 L26 9.6 L13.2 14.6 Z" fill="${color}" stroke="rgba(0,0,0,.3)" stroke-width="0.8" stroke-linejoin="round"/>
    <circle cx="12.1" cy="4.4" r="2.6" fill="${color}" stroke="rgba(0,0,0,.3)" stroke-width="0.8"/>
  </svg>`;
}

export function clusterHtml(count: number, color: string | null): string {
  const size = count < 10 ? 30 : count < 100 ? 36 : 42;
  const dot = color ?? "#2878D0";
  return `<div style="width:${size}px;height:${size}px;border-radius:999px;background:rgba(17,17,17,.88);border:2px solid ${dot};display:flex;align-items:center;justify-content:center;color:#fff;font:700 ${Math.round(
    size * 0.4,
  )}px/1 system-ui,-apple-system,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.45);cursor:pointer;user-select:none">${count}</div>`;
}

export function userDotHtml(): string {
  return `<div style="width:16px;height:16px;border-radius:999px;background:#2f7ef7;border:3px solid #fff;box-shadow:0 0 0 4px rgba(47,126,247,.3),0 1px 4px rgba(0,0,0,.4)"></div>`;
}

export function daysLeft(expiresAt: string): number {
  const ms = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function labelFor(category: Category | undefined, locale = "it"): string {
  if (!category) return "";
  return category.label[locale] ?? category.label.it ?? category.key;
}
