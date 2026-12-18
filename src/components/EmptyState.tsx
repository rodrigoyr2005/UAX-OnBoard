import { Icon } from "./Icon";

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-sm text-slate-700">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500">
        <Icon name="search" className="h-6 w-6" />
      </span>
      <p>{children}</p>
    </div>
  );
}
