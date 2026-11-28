"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import VerifyPanel from "@/components/auth/VerifyPanel";

const inputClass =
  "w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm outline-none placeholder:text-zinc-400 focus:border-blue-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"form" | "verify">("form");
  const [initialToken, setInitialToken] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          nickname: nickname.trim(),
          anonymous_default: anonymous,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Errore ${res.status}`);
      setInitialToken(data.verify_token ?? null);
      setStep("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "errore di rete");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Crea un account"
      subtitle="Registrazione gratuita: serve una email valida e una password. Puoi restare anonimo."
    >
      {step === "form" ? (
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
            placeholder="Password (min. 8 caratteri)"
            required
            minLength={8}
            autoComplete="new-password"
            className={inputClass}
            aria-label="Password"
          />
          <input
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Nickname (opzionale)"
            maxLength={24}
            autoComplete="nickname"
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
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {busy ? "Registrazione in corso…" : "Registrati"}
          </button>
          <p className="text-center text-xs text-zinc-500">
            Hai già un account?{" "}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              Accedi
            </Link>
          </p>
        </form>
      ) : (
        <VerifyPanel
          email={email}
          password={password}
          initialToken={initialToken}
          onVerified={() => {
            router.push("/account");
            router.refresh();
          }}
        />
      )}
    </AuthShell>
  );
}
