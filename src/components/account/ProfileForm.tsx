"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  nickname: string | null;
  anonymousDefault: boolean;
};

const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm outline-none placeholder:text-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function ProfileForm({ nickname, anonymousDefault }: Props) {
  const router = useRouter();
  const [nick, setNick] = useState(nickname ?? "");
  const [anonymous, setAnonymous] = useState(anonymousDefault);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: nick.trim(), anonymous_default: anonymous }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Errore ${res.status}`);
      setMessage({ kind: "ok", text: "Profilo aggiornato" });
      router.refresh();
    } catch (err) {
      setMessage({ kind: "error", text: err instanceof Error ? err.message : "errore di rete" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <input
        value={nick}
        onChange={(e) => setNick(e.target.value)}
        placeholder="Nickname (opzionale)"
        maxLength={24}
        className={inputClass}
        aria-label="Nickname"
      />
      <label className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={anonymous}
          onChange={(e) => setAnonymous(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-zinc-300"
        />
        Pubblica in forma anonima per default
      </label>
      {message && (
        <p className={`text-xs ${message.kind === "ok" ? "text-green-600" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
      >
        {busy ? "Salvataggio…" : "Salva profilo"}
      </button>
    </form>
  );
}
