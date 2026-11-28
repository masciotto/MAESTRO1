import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { query, queryOne } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import ProfileForm from "@/components/account/ProfileForm";
import LogoutButton from "@/components/account/LogoutButton";

export const instant = false;

type PostRow = {
  id: number;
  title: string | null;
  kind: string;
  status: string;
  category_key: string;
  color: string;
  label: Record<string, string>;
  green_count: number;
  orange_count: number;
  red_count: number;
  published_at: Date;
  expires_at: Date;
};

type LedgerRow = {
  id: number;
  amount: number;
  balance_after: number;
  reason: string;
  created_at: Date;
};

function splitByStatus(posts: PostRow[]): { active: PostRow[]; closed: PostRow[] } {
  const now = Date.now();
  const isClosed = (p: PostRow) =>
    p.status !== "active" || new Date(p.expires_at).getTime() <= now;
  return { active: posts.filter((p) => !isClosed(p)), closed: posts.filter(isClosed) };
}

function formatDate(value: Date): string {
  return new Date(value).toLocaleString("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const head = local.slice(0, 2);
  return `${head}${"*".repeat(Math.max(1, local.length - 2))}@${domain}`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-500">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const [posts, totals, voters, wallet, ledger] = await Promise.all([
    query<PostRow>(
      `SELECT p.id, p.title, p.kind, p.status, p.green_count, p.orange_count, p.red_count,
              p.published_at, p.expires_at, c.key AS category_key, c.color, c.label
       FROM posts p
       JOIN categories c ON c.id = p.category_id
       WHERE p.author_user_id = $1
       ORDER BY p.published_at DESC
       LIMIT 50`,
      [user.id],
    ),
    queryOne<{ green: number; orange: number; red: number }>(
      `SELECT COALESCE(SUM(green_count), 0) AS green,
              COALESCE(SUM(orange_count), 0) AS orange,
              COALESCE(SUM(red_count), 0) AS red
       FROM posts WHERE author_user_id = $1`,
      [user.id],
    ),
    queryOne<{ voters: number }>(
      `SELECT count(*) AS voters
       FROM post_votes v
       JOIN posts p ON p.id = v.post_id
       WHERE p.author_user_id = $1`,
      [user.id],
    ),
    queryOne<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [user.id]),
    query<LedgerRow>(
      `SELECT id, amount, balance_after, reason, created_at
       FROM coin_ledger
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.id],
    ),
  ]);

  const { active, closed } = splitByStatus(posts);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/" className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
            ← Mappa
          </Link>
          <h1 className="mt-1 text-2xl font-black text-zinc-900 dark:text-zinc-50">Il tuo account</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
            {maskEmail(user.email)}
            {user.nickname && <span className="ml-2 font-semibold">@{user.nickname}</span>}
            <span
              className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                user.email_verified_at
                  ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
              }`}
            >
              {user.email_verified_at ? "email verificata" : "email da verificare"}
            </span>
          </p>
        </div>
        <LogoutButton />
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Profilo">
          <ProfileForm
            nickname={user.nickname}
            anonymousDefault={user.anonymous_default}
          />
          <p className="mt-3 text-xs text-zinc-500">
            La piattaforma espone solo il nickname, mai l&apos;email.
          </p>
        </Section>

        <Section title="Saldo Coin">
          <p className="text-4xl font-black tabular-nums text-zinc-900 dark:text-zinc-50">
            {wallet?.balance ?? 0}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Acquisto Coin e ricompense arrivano con la Fase 5.
          </p>
        </Section>

        <Section title="Voti ricevuti">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#188A50] px-3 py-2 text-center text-white">
              <div className="text-lg font-bold tabular-nums">{totals?.green ?? 0}</div>
              <div className="text-[10px] uppercase">verdi</div>
            </div>
            <div className="rounded-xl bg-[#DB942B] px-3 py-2 text-center text-white">
              <div className="text-lg font-bold tabular-nums">{totals?.orange ?? 0}</div>
              <div className="text-[10px] uppercase">arancioni</div>
            </div>
            <div className="rounded-xl bg-[#C84444] px-3 py-2 text-center text-white">
              <div className="text-lg font-bold tabular-nums">{totals?.red ?? 0}</div>
              <div className="text-[10px] uppercase">rossi</div>
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-500">{voters?.voters ?? 0} persone hanno votato</p>
        </Section>

        <Section title="Registro transazioni">
          {ledger.length === 0 ? (
            <p className="text-sm text-zinc-500">Nessun movimento di Coin.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
              {ledger.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                      {row.reason}
                    </p>
                    <p className="text-xs text-zinc-500">{formatDate(row.created_at)}</p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p
                      className={`font-bold ${
                        row.amount >= 0 ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {row.amount > 0 ? `+${row.amount}` : row.amount}
                    </p>
                    <p className="text-xs text-zinc-500">saldo {row.balance_after}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Le mie pubblicazioni">
        {posts.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Nessuna pubblicazione: la mappa è il prodotto, pubblica dalla mappa (Fase 3).
          </p>
        ) : (
          <div className="space-y-4">
            {active.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Attive ({active.length})
                </h3>
                <PostList posts={active} />
              </div>
            )}
            {closed.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Scadute o chiuse ({closed.length})
                </h3>
                <PostList posts={closed} />
              </div>
            )}
          </div>
        )}
      </Section>
    </main>
  );
}

function PostList({ posts }: { posts: PostRow[] }) {
  return (
    <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
      {posts.map((post) => (
        <li key={post.id} className="flex items-center justify-between gap-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: post.color }}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {post.title ?? "Senza titolo"}
              </p>
              <p className="text-xs text-zinc-500">
                {post.label?.it ?? post.category_key} · {post.kind} · {formatDate(post.published_at)}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1 text-xs tabular-nums">
            <span className="rounded-md bg-[#188A50] px-1.5 py-0.5 text-white">{post.green_count}</span>
            <span className="rounded-md bg-[#DB942B] px-1.5 py-0.5 text-white">{post.orange_count}</span>
            <span className="rounded-md bg-[#C84444] px-1.5 py-0.5 text-white">{post.red_count}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
