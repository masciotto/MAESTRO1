"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Supercluster from "supercluster";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import ContentPanel from "./ContentPanel";

import {
  buildStyle,
  clusterHtml,
  flagHtml,
  userDotHtml,
  type Category,
  type MapConfig,
  type Post,
  type Theme,
} from "./map-utils";

type ClusterProperties = Post & {
  cluster?: boolean;
  cluster_id?: number;
  point_count?: number;
};

const THEME_STORAGE_KEY = "maestro:theme";
const NOMINATIM = "https://nominatim.openstreetmap.org/search";

type AuthUser = {
  id: number;
  email: string;
  nickname: string | null;
  anonymous_default: boolean;
  email_verified: boolean;
};

export default function MapShell() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const fetchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [config, setConfig] = useState<MapConfig | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [theme, setTheme] = useState<Theme>("light");
  const [activeCategories, setActiveCategories] = useState<string[]>([]);
  const [userPosition, setUserPosition] = useState<[number, number] | null>(null);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<Array<{ lat: number; lng: number; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  const index = useMemo(() => {
    const clusterIndex = new Supercluster({ radius: 55, maxZoom: 17 });
    clusterIndex.load(
      posts.map((post) => ({
        type: "Feature" as const,
        geometry: { type: "Point" as const, coordinates: [post.lng, post.lat] },
        properties: post as unknown as Record<string, unknown>,
      })),
    );
    return clusterIndex;
  }, [posts]);

  const selectedPost = posts.find((p) => p.id === selectedId) ?? null;

  const fetchPosts = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = map.getBounds();
    const params = new URLSearchParams({
      bbox: [
        bounds.getWest(),
        bounds.getSouth(),
        bounds.getEast(),
        bounds.getNorth(),
      ]
        .map((n) => n.toFixed(4))
        .join(","),
    });
    if (activeCategories.length > 0) params.set("categories", activeCategories.join(","));
    if (userPosition) {
      params.set("user_lat", String(userPosition[1]));
      params.set("user_lng", String(userPosition[0]));
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/v1/posts?${params.toString()}`);
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data: { posts: Post[]; truncated: boolean } = await res.json();
      setPosts(data.posts);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "impossibile caricare i contenuti");
    } finally {
      setLoading(false);
    }
  }, [activeCategories, userPosition]);

  const scheduleFetch = useCallback(() => {
    if (fetchTimerRef.current) clearTimeout(fetchTimerRef.current);
    fetchTimerRef.current = setTimeout(() => {
      void fetchPosts();
    }, 250);
  }, [fetchPosts]);

  const scheduleFetchRef = useRef(scheduleFetch);
  useEffect(() => {
    scheduleFetchRef.current = scheduleFetch;
  }, [scheduleFetch]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
        if (stored === "light" || stored === "dark") setTheme(stored);
        const [configRes, categoriesRes, meRes] = await Promise.all([
          fetch("/api/v1/config"),
          fetch("/api/v1/categories"),
          fetch("/api/v1/auth/me"),
        ]);
        if (!configRes.ok || !categoriesRes.ok) throw new Error("API non raggiungibili");
        const configData: MapConfig = await configRes.json();
        const categoriesData: { categories: Category[] } = await categoriesRes.json();
        const meData: { user: AuthUser | null } = meRes.ok
          ? await meRes.json()
          : { user: null };
        if (cancelled) return;
        setConfig(configData);
        setCategories(categoriesData.categories ?? []);
        setAuthUser(meData.user ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "errore di inizializzazione");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!config || !containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: buildStyle(config.tiles[theme], config.attribution),
      center: [0, 24],
      zoom: 1.5,
      minZoom: 1,
      maxZoom: 18,
      attributionControl: false,
      dragRotate: false,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      mapRef.current = map;
      scheduleFetchRef.current();
    });
    map.on("moveend", () => scheduleFetchRef.current());
    map.on("click", (event: maplibregl.MapMouseEvent) => {
      const target = event.originalEvent.target as HTMLElement | null;
      if (target && target.tagName === "CANVAS") setSelectedId(null);
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  useEffect(() => {
    if (!config || !mapRef.current) return;
    mapRef.current.setStyle(buildStyle(config.tiles[theme], config.attribution));
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme, config]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = map.getBounds();
    const bbox: [number, number, number, number] = [
      bounds.getWest(),
      bounds.getSouth(),
      bounds.getEast(),
      bounds.getNorth(),
    ];
    const zoom = Math.max(0, Math.floor(map.getZoom()));

    for (const feature of index.getClusters(bbox, zoom)) {
      const props = feature.properties as ClusterProperties;
      const center: [number, number] = [
        feature.geometry.coordinates[0],
        feature.geometry.coordinates[1],
      ];
      const element = document.createElement("div");

      if (props.cluster) {
        element.innerHTML = clusterHtml(props.point_count ?? 0, null);
        element.addEventListener("click", (event) => {
          event.stopPropagation();
          const expansionZoom = index.getClusterExpansionZoom(props.cluster_id ?? 0);
          map.easeTo({ center, zoom: expansionZoom });
        });
        markersRef.current.push(
          new maplibregl.Marker({ element, anchor: "center" }).setLngLat(center).addTo(map),
        );
      } else {
        element.innerHTML = flagHtml(props.color, props.id === selectedId);
        element.addEventListener("click", (event) => {
          event.stopPropagation();
          setSelectedId(props.id);
        });
        markersRef.current.push(
          new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat(center).addTo(map),
        );
      }
    }
  }, [index, selectedId, config, theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }
    if (userPosition) {
      const element = document.createElement("div");
      element.innerHTML = userDotHtml();
      userMarkerRef.current = new maplibregl.Marker({ element, anchor: "center" })
        .setLngLat(userPosition)
        .addTo(map);
    }
  }, [userPosition, config]);

  useEffect(() => {
    void fetchPosts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategories]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) return;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const url = `${NOMINATIM}?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
          const res = await fetch(url, { headers: { Accept: "application/json" } });
          if (!res.ok) return;
          const data: Array<{ lat: string; lon: string; display_name: string }> = await res.json();
          setPlaces(
            data.map((item) => ({
              lat: Number(item.lat),
              lng: Number(item.lon),
              name: item.display_name,
            })),
          );
        } catch {
          setPlaces([]);
        }
      })();
    }, 450);
    return () => clearTimeout(timer);
  }, [query]);

  const goToPlace = useCallback((place: { lat: number; lng: number; name: string }) => {
    mapRef.current?.flyTo({ center: [place.lng, place.lat], zoom: 11, duration: 1600 });
    setPlaces([]);
    setQuery(place.name.split(",")[0]);
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocalizzazione non supportata da questo browser");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: [number, number] = [
          position.coords.longitude,
          position.coords.latitude,
        ];
        setUserPosition(coords);
        mapRef.current?.flyTo({ center: coords, zoom: 14, duration: 1600 });
        setError(null);
      },
      (err) => setError(err.message),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  const toggleCategory = useCallback((key: string) => {
    setActiveCategories((current) =>
      current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    );
    setSelectedId(null);
  }, []);

  const resetView = useCallback(() => {
    mapRef.current?.flyTo({ center: [0, 24], zoom: 1.5, duration: 1400 });
  }, []);

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-zinc-100 dark:bg-zinc-950">
      <header className="relative z-30 flex items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2 sm:gap-4 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950">
        <button
          onClick={resetView}
          className="flex flex-col items-start leading-none"
          title="Torna al pianeta"
        >
          <span className="text-sm font-black tracking-[0.22em] sm:text-base">MAESTRO</span>
          <span className="hidden text-[9px] uppercase tracking-[0.18em] text-zinc-500 sm:block">
            The World Is Your Canvas
          </span>
        </button>

        <div className="relative min-w-0 flex-1 sm:max-w-md">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca una città o un luogo…"
            className="w-full rounded-full border border-zinc-300 bg-zinc-50 px-4 py-2 text-sm outline-none placeholder:text-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            aria-label="Cerca un luogo"
          />
          {query.trim().length >= 3 && places.length > 0 && (
            <ul className="absolute inset-x-0 top-11 z-40 max-h-64 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
              {places.map((place, i) => (
                <li key={`${place.lat}-${place.lng}-${i}`}>
                  <button
                    onClick={() => goToPlace(place)}
                    className="block w-full px-4 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    {place.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={authUser ? "/account" : "/login"}
            className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            title={authUser ? "Il tuo account" : "Accedi o registrati"}
          >
            {authUser ? (authUser.nickname ?? "Account") : "Accedi"}
          </Link>
          <span
            className="hidden rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-600 sm:inline-flex dark:border-zinc-700 dark:text-zinc-300"
            title="Saldo disponibile con l'account (Fase 5)"
          >
            Coin —
          </span>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className="rounded-full border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            aria-label="Cambia tema mappa"
          >
            {theme === "light" ? "Scuro" : "Chiaro"}
          </button>
        </div>
      </header>

      <div className="relative min-h-0 flex-1">
        <div ref={containerRef} className="h-full w-full" />

        {loading && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-zinc-900/80 px-3 py-1 text-[11px] text-white">
            caricamento…
          </div>
        )}

        {error && (
          <div className="absolute left-1/2 top-3 z-20 max-w-[90%] -translate-x-1/2 rounded-full bg-red-600/95 px-4 py-1.5 text-center text-[11px] text-white">
            {error}
          </div>
        )}

        {!error && posts.length === 0 && !loading && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-20 -translate-x-1/2 rounded-full bg-zinc-900/80 px-4 py-1.5 text-[11px] text-white">
            Nessun contenuto visibile in questa area
          </div>
        )}

        <div className="absolute bottom-3 left-3 z-20 max-w-[calc(100%-6rem)] rounded-2xl border border-zinc-200 bg-white/95 p-2 shadow-lg backdrop-blur sm:p-3 dark:border-zinc-700 dark:bg-zinc-900/95">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Bandiere
            </span>
            {activeCategories.length > 0 && (
              <button
                onClick={() => setActiveCategories([])}
                className="text-[10px] font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                mostra tutte
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((category) => {
              const active =
                activeCategories.length === 0 || activeCategories.includes(category.key);
              return (
                <button
                  key={category.key}
                  onClick={() => toggleCategory(category.key)}
                  title={category.description?.it ?? category.label?.it}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-opacity ${
                    active
                      ? "border-transparent text-white shadow-sm"
                      : "border-zinc-300 text-zinc-400 opacity-60 dark:border-zinc-600"
                  }`}
                  style={
                    active
                      ? { backgroundColor: category.color }
                      : { borderColor: category.color, color: category.color, opacity: 0.55 }
                  }
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: active ? "#fff" : category.color,
                    }}
                  />
                  {category.label?.it ?? category.key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="absolute right-3 top-24 z-20 flex flex-col items-end gap-2 sm:bottom-14 sm:right-4 sm:top-auto">
          <button
            onClick={locate}
            className="rounded-full border border-zinc-200 bg-white/95 px-3 py-2 text-xs font-semibold text-zinc-700 shadow-lg backdrop-blur hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-200"
            title="Torna alla mia posizione"
          >
            ⌖ La mia posizione
          </button>
        </div>

        <ContentPanel
          post={selectedPost}
          categories={categories}
          userPosition={userPosition}
          onClose={() => setSelectedId(null)}
        />

        {notice && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 p-6">
            <div className="max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                Pubblica un contenuto
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
                {notice}
              </p>
              <button
                onClick={() => setNotice(null)}
                className="mt-4 w-full rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
              >
                Ho capito
              </button>
            </div>
          </div>
        )}
      </div>

      <footer className="z-30 flex items-center justify-between gap-3 border-t border-zinc-200 bg-white px-3 py-2 sm:px-4 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="min-w-0 text-[11px] leading-tight text-zinc-500">
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
            {posts.length}
          </span>{" "}
          contenuti visibili
          <span className="hidden sm:inline"> · bandiere colorate per categoria</span>
        </div>
        <button
          onClick={() =>
            setNotice(
              "La pubblicazione arriva con la Fase 2 (account con verifica email) e la Fase 3 (wallet Coin). In questa build la mappa e i contenuti sono già attivi.",
            )
          }
          className="shrink-0 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-blue-500 sm:px-5 sm:text-sm"
        >
          Pubblica un contenuto
        </button>
      </footer>
    </div>
  );
}
