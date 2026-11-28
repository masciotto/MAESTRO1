"use client";

import { useState } from "react";

type Props = {
  email: string;
  password?: string;
  initialToken?: string | null;
  onVerified: () => void;
};

const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm outline-none placeholder:text-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function VerifyPanel({ email, password, initialToken, onVerified }: Props) {
  const [token, setToken] = useState(initialToken ?? "");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitVerify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Errore ${res.status}`);
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : "errore di rete");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!password) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Errore ${res.status}`);
      if (data.verify_token) setToken(data.verify_token);
      setNotice(data.message ?? "Nuovo codice generato");
    } catch (err) {
      setError(err instanceof Error ? err.message : "errore di rete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submitVerify} className="space-y-3">
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Codice di verifica per <span className="font-semibold">{email}</span>
      </p>
      <input
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Codice di verifica"
        required
        className={inputClass}
        aria-label="Codice di verifica"
      />
      {notice && <p className="text-xs text-zinc-500">{notice}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
      >
        {busy ? "Verifica in corso…" : "Verifica e accedi"}
      </button>
      {password && (
        <button
          type="button"
          onClick={resend}
          disabled={busy}
          className="w-full rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Reinvia codice
        </button>
      )}
    </form>
  );
}
