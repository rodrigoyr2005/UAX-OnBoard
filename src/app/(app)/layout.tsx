import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { navItemsFor } from "@/components/navigation";
import { Sidebar } from "@/components/Sidebar";
import { ROLE_LABELS } from "@/domain/rbac/permissions";
import { usesRealGitHub } from "@/infra/github";
import { requireUser } from "@/infra/session/session";
import { logoutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const mockMode = !usesRealGitHub();
  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="bg-gradient-to-b from-navy-900 via-navy-900 to-navy-950 md:w-64 md:shrink-0">
        <aside className="relative overflow-hidden px-3 py-4 text-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:px-4 md:py-6">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-teal-500/10 blur-3xl"
          />
          <div className="relative mb-4 flex items-center justify-between md:mb-8 md:block">
            <Link href="/dashboard" className="flex items-center gap-3 text-lg font-bold tracking-tight">
              <LogoMark />
              <span>
                OnBoard
                <span className="hidden text-xs font-normal text-slate-300 md:block">
                  Access Lifecycle Manager
                </span>
              </span>
            </Link>
          </div>
          <div className="relative md:flex-1">
            <Sidebar items={navItemsFor(user.role)} />
          </div>
          <div className="relative mt-4 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <Avatar name={user.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold" data-testid="current-user">
                  {user.name}
                </p>
                <p className="text-xs text-slate-300">
                  Role: <span data-testid="current-role">{ROLE_LABELS[user.role]}</span>
                </p>
              </div>
            </div>
            <form action={logoutAction} className="mt-3">
              <button
                type="submit"
                className="btn btn-sm w-full border border-white/20 bg-white/5 text-white shadow-none hover:bg-white/15"
              >
                <Icon name="logout" className="h-4 w-4" />
                Log out
              </button>
            </form>
          </div>
        </aside>
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/75 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 md:px-8">
            <p className="flex items-center gap-2 text-sm text-slate-700">
              <Icon name="calendar" className="h-4 w-4 text-slate-500" />
              {today}
            </p>
            {mockMode ? (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-700/20">
                <Icon name="code" className="h-3.5 w-3.5" />
                <span>
                  GitHub automation is running in <strong>mock mode</strong> (no real API calls).
                </span>
              </p>
            ) : (
              <p className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-900 ring-1 ring-green-700/20">
                <Icon name="code" className="h-3.5 w-3.5" />
                <span>
                  GitHub automation: <strong>real mode</strong>
                </span>
              </p>
            )}
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
