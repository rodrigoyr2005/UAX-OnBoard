/** OnBoard mark: a key inside a rounded tile (decorative; the product name is always shown next to it). */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid place-items-center rounded-xl bg-gradient-to-br from-teal-400 to-accent-700 text-white shadow-lg shadow-teal-900/30 ring-1 ring-white/20 ${className}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-[55%] w-[55%]">
        <circle cx="8" cy="15" r="4" />
        <path d="m11 12 8.5-8.5M16 6l2.5 2.5M13.5 8.5 16 11" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
