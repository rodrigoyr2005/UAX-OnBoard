import { redirect } from "next/navigation";
import { Icon, type IconName } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { getCurrentUser } from "@/infra/session/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "templates",
    title: "Role templates",
    text: "Register a joiner once; every access task is generated for you.",
  },
  {
    icon: "alert",
    title: "Orphaned access alerts",
    text: "Forgotten revocations turn red on the dashboard before they become a risk.",
  },
  {
    icon: "code",
    title: "GitHub automation",
    text: "Repository access is granted and removed automatically.",
  },
  {
    icon: "audit",
    title: "Audit trail",
    text: "Every change is recorded and exportable as evidence.",
  },
];

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-accent-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl"
        />
        <div className="relative flex items-center gap-3 text-xl font-bold">
          <LogoMark className="h-11 w-11" />
          OnBoard
        </div>
        <div className="relative max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-teal-300">
            Access Lifecycle Manager
          </p>
          <p className="mt-4 text-4xl font-bold leading-tight tracking-tight">
            The right access on day one. <span className="text-teal-300">None after the last day.</span>
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 backdrop-blur"
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal-400/15 text-teal-300">
                  <Icon name={feature.icon} />
                </span>
                <p className="mt-3 font-semibold">{feature.title}</p>
                <p className="mt-1 text-sm text-slate-300">{feature.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-slate-300">
          Capstone Project · Planning and Management of IT Projects · UAX 2026/27
        </p>
      </section>

      <section className="flex items-center justify-center bg-slate-50 px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <LogoMark className="h-11 w-11" />
            <div>
              <p className="text-xl font-bold text-navy-900">OnBoard</p>
              <p className="text-sm text-slate-700">Access Lifecycle Manager</p>
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-700">Sign in to manage joiners, leavers and their access.</p>
          <div className="card mt-8 p-6">
            <LoginForm />
          </div>
        </div>
      </section>
    </main>
  );
}
