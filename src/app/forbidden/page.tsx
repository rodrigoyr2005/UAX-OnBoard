import Link from "next/link";

export const metadata = { title: "Access denied" };

export default function ForbiddenPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-24 text-center">
      <p className="text-sm font-semibold text-red-800">403</p>
      <h1 className="mt-2 text-2xl font-bold text-navy-900">Access denied</h1>
      <p className="mt-3 text-slate-700">Your role does not allow you to open this page.</p>
      <Link href="/dashboard" className="btn-primary mt-6">
        Back to dashboard
      </Link>
    </main>
  );
}
