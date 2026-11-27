"use client";

import { type Category, type Post, daysLeft } from "./map-utils";

type Props = {
  post: Post | null;
  categories: Category[];
  userPosition: [number, number] | null;
  onClose: () => void;
};

function distanceMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const dLat = ((b[1] - a[1]) * Math.PI) / 180;
  const dLng = ((b[0] - a[0]) * Math.PI) / 180;
  const lat1 = (a[1] * Math.PI) / 180;
  const lat2 = (b[1] * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

const VOTE_COLORS = [
  { key: "green", color: "#188A50", label: "verdi" },
  { key: "orange", color: "#DB942B", label: "arancioni" },
  { key: "red", color: "#C84444", label: "rossi" },
] as const;

export default function ContentPanel({ post, categories, userPosition, onClose }: Props) {
  if (!post) return null;

  const category = categories.find((c) => c.key === post.category_key);
  const total = post.green_count + post.orange_count + post.red_count;
  const distance =
    userPosition != null
      ? distanceMeters(userPosition, [post.lng, post.lat])
      : null;
  const author = post.is_anonymous
    ? (post.public_nickname ?? "Anonimo")
    : (post.public_nickname ?? "Autore non specificato");

  return (
    <aside
      className="absolute inset-x-0 bottom-0 z-30 max-h-[62vh] overflow-y-auto border-t border-zinc-200 bg-white/97 p-4 shadow-[0_-8px_30px_rgba(0,0,0,.25)] backdrop-blur sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[380px] sm:border-l sm:border-t-0 sm:shadow-[-8px_0_30px_rgba(0,0,0,.2)]"
      aria-label="Contenuto selezionato"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold text-white"
          style={{ backgroundColor: post.color }}
        >
          {category?.icon ? "●" : "●"} {category?.label?.it ?? post.category_key}
        </span>
        <button
          onClick={onClose}
          className="rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          aria-label="Chiudi"
        >
          Chiudi
        </button>
      </div>

      <h2 className="text-lg font-bold leading-snug text-zinc-900 dark:text-zinc-50">
        {post.title ?? "Senza titolo"}
      </h2>
      <p className="mt-1 text-xs text-zinc-500">{author}</p>

      {post.body ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          {post.body}
        </p>
      ) : (
        <p className="mt-3 text-sm italic text-zinc-400">Contenuto senza testo.</p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        {VOTE_COLORS.map((v) => (
          <div
            key={v.key}
            className="flex flex-col items-center rounded-xl py-2 text-white"
            style={{ backgroundColor: v.color }}
          >
            <span className="text-lg font-bold tabular-nums">
              {v.key === "green"
                ? post.green_count
                : v.key === "orange"
                  ? post.orange_count
                  : post.red_count}
            </span>
            <span className="text-[10px] uppercase tracking-wide">{v.label}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-center text-[11px] text-zinc-500">
        {total === 0 ? "Nessun voto" : `${total} votanti`}
        {" · "}
        Voto dal semaforo: in arrivo con la Fase 4
      </p>

      <dl className="mt-4 space-y-2 border-t border-zinc-200 pt-3 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        <div className="flex justify-between gap-3">
          <dt>Posizione</dt>
          <dd className="tabular-nums">
            {post.lat.toFixed(5)}, {post.lng.toFixed(5)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Distanza da te</dt>
          <dd className="tabular-nums">
            {distance != null ? formatDistance(distance) : "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Visibilità</dt>
          <dd>
            {post.visibility === "global"
              ? "Globale"
              : `Prossimità (≤ ${post.radius_m} m)`}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Vita residua</dt>
          <dd>{daysLeft(post.expires_at)} giorni</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Tipo</dt>
          <dd>{post.kind}</dd>
        </div>
      </dl>
    </aside>
  );
}
