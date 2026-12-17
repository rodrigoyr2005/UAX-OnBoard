import { redirect } from "next/navigation";
import { getCurrentUser } from "@/infra/session/session";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <main className="grid min-h-screen place-items-center bg-navy-900 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <span
            aria-hidden="true"
            className="mx-auto grid h-12 w-12 place-items-center rounded-lg bg-accent-700 text-lg font-bold"
          >
            OB
          </span>
          <h1 className="mt-3 text-2xl font-bold">OnBoard</h1>
          <p className="text-sm text-slate-300">Access Lifecycle Manager</p>
        </div>
        <div className="card">
          <h2 className="mb-4 text-lg font-semibold text-navy-900">Sign in to your account</h2>
          <LoginForm />
        </div>
        <p className="mt-4 text-center text-xs text-slate-300">
          Demo accounts: hr@onboard.local · it@onboard.local · admin@onboard.local
        </p>
      </div>
    </main>
  );
}
