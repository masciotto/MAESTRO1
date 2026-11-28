"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import VerifyPanel from "@/components/auth/VerifyPanel";

const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm outline-none placeholder:text-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.needs_verification) {
          setNeedsVerify(true);
          throw new Error(data.error ?? "Email non verificata");
        }
        throw new Error(data.error ?? `Errore ${res.status}`);
      }
      const next = new URLSearchParams(window.location.search).get("next") ?? "/account";
      router.push(next.startsWith("/") ? next : "/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "errore di rete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Accedi"
      subtitle="Inserisci le tue credenziali per entrare in MAESTRO."
    >
      {needsVerify ? (
        <VerifyPanel
          email={email.trim()}
          password={password}
          onVerified={() => {
            router.push("/account");
            router.refresh();
          }}
        />
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            required
            autoComplete="email"
            className={inputClass}
            aria-label="Email"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            required
            autoComplete="current-password"
            className={inputClass}
            aria-label="Password"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {busy ? "Accesso in corso…" : "Accedi"}
          </button>
          <p className="text-center text-xs text-zinc-500">
            Non hai un account?{" "}
            <Link href="/register" className="font-semibold text-blue-600 hover:underline">
              Registrati
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
