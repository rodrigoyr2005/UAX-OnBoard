import { Icon, type IconName } from "./Icon";

export function PageHeader({
  title,
  description,
  actions,
  icon,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {icon ? (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent-600 to-navy-800 text-white shadow-lg shadow-teal-900/20">
            <Icon name={icon} className="h-6 w-6" />
          </span>
        ) : null}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 md:text-3xl">{title}</h1>
          {description ? <p className="mt-1 max-w-2xl text-sm text-slate-700">{description}</p> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
