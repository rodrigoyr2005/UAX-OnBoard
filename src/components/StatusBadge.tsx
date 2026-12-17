type Tone = "green" | "amber" | "red" | "blue" | "gray";

const TONES: Record<Tone, string> = {
  green: "bg-green-100 text-green-900 ring-green-700/30",
  amber: "bg-amber-100 text-amber-900 ring-amber-700/30",
  red: "bg-red-100 text-red-900 ring-red-700/30",
  blue: "bg-sky-100 text-sky-900 ring-sky-700/30",
  gray: "bg-slate-100 text-slate-800 ring-slate-600/30",
};

const ICONS: Record<Tone, string> = { green: "✓", amber: "●", red: "!", blue: "→", gray: "–" };

/** Colour *and* text, so status is never conveyed by colour alone (WCAG 1.4.1). */
const STATUS_TONES: Record<string, Tone> = {
  DONE: "green",
  ACTIVE: "green",
  PENDING: "amber",
  ONBOARDING: "blue",
  OFFBOARDING: "amber",
  OFFBOARDED: "gray",
  FAILED: "red",
  ORPHANED: "red",
  OVERDUE: "red",
  GRANT: "blue",
  REVOKE: "gray",
  MANUAL: "gray",
  AUTOMATED_GITHUB: "blue",
  INACTIVE: "gray",
};

function humanize(value: string): string {
  if (value === "AUTOMATED_GITHUB") return "Automated (GitHub)";
  return value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, " ");
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = STATUS_TONES[status] ?? "gray";
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]}`}
      data-status={status}
    >
      <span aria-hidden="true">{ICONS[tone]}</span>
      {label ?? humanize(status)}
    </span>
  );
}
