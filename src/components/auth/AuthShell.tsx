import type { ReactNode } from "react";
import Link from "next/link";

type Props = {
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export default function AuthShell({ title, subtitle, children }: Props) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-zinc-100 px-4 py-10 dark:bg-zinc-950">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-6 flex flex-col items-start leading-none">
          <span className="text-base font-black tracking-[0.22em] text-zinc-900 dark:text-zinc-50">
            MAESTRO
          </span>
          <span className="text-[9px] uppercase tracking-[0.18em] text-zinc-500">
            The World Is Your Canvas
          </span>
        </Link>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
              {subtitle}
            </p>
          )}
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </main>
  );
}
