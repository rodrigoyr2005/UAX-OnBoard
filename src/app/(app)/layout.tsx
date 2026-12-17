import Link from "next/link";
import { navItemsFor } from "@/components/navigation";
import { Sidebar } from "@/components/Sidebar";
import { ROLE_LABELS } from "@/domain/rbac/permissions";
import { usesRealGitHub } from "@/infra/github";
import { requireUser } from "@/infra/session/session";
import { logoutAction } from "./actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const mockMode = !usesRealGitHub();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <aside className="bg-navy-900 px-3 py-4 text-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:px-4 md:py-6">
        <div className="mb-4 flex items-center justify-between md:mb-8 md:block">
          <Link href="/dashboard" className="flex items-center gap-2 text-lg font-bold">
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-md bg-accent-700 text-sm"
            >
              OB
            </span>
            OnBoard
          </Link>
          <p className="hidden text-xs text-slate-300 md:mt-1 md:block">Access Lifecycle Manager</p>
        </div>
        <Sidebar items={navItemsFor(user.role)} />
        <div className="mt-4 border-t border-navy-700 pt-4 md:absolute md:bottom-6 md:left-4 md:right-4">
          <p className="truncate text-sm font-medium" data-testid="current-user">
            {user.name}
          </p>
          <p className="text-xs text-slate-300">
            Role: <span data-testid="current-role">{ROLE_LABELS[user.role]}</span>
          </p>
          <form action={logoutAction} className="mt-3">
            <button
              type="submit"
              className="btn btn-sm w-full border border-slate-400 text-white hover:bg-navy-800"
            >
              Log out
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {mockMode ? (
          <p className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
            GitHub automation is running in <strong>mock mode</strong> (no real API calls).
          </p>
        ) : null}
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
