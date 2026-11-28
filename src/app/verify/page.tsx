"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";

function VerifyContent() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const started = useRef(false);
  const [state, setState] = useState<"idle" | "busy" | "ok" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    setState("busy");
    void (async () => {
      try {
        const res = await fetch("/api/v1/auth/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? `Errore ${res.status}`);
        setState("ok");
        setMessage("Email verificata: accesso effettuato");
        setTimeout(() => {
          router.push("/account");
          router.refresh();
        }, 700);
      } catch (err) {
        setState("error");
        setMessage(err instanceof Error ? err.message : "errore di rete");
      }
    })();
  }, [token, router]);

  return (
    <div className="space-y-3 text-sm">
      {state === "idle" && <p className="text-zinc-500">Nessun codice nell&apos;indirizzo.</p>}
      {state === "busy" && <p className="text-zinc-500">Verifica in corso…</p>}
      {state === "ok" && <p className="text-green-600">{message}</p>}
      {state === "error" && (
        <div className="space-y-3">
          <p className="text-red-600">{message}</p>
          <Link
            href="/login"
            className="block rounded-xl bg-blue-600 px-4 py-2.5 text-center text-sm font-bold text-white hover:bg-blue-500"
          >
            Vai all&apos;accesso
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VerifyPage() {
  return (
    <AuthShell
      title="Verifica email"
      subtitle="Conferma l'indirizzo per attivare l'account."
    >
      <Suspense fallback={<p className="text-sm text-zinc-500">Caricamento…</p>}>
        <VerifyContent />
      </Suspense>
    </AuthShell>
  );
}
