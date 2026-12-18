"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";
import type { NavItem } from "./navigation";

export function Sidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const renderItem = (item: NavItem) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={`group relative flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            active
              ? "bg-white/10 text-white shadow-inner ring-1 ring-white/10"
              : "text-slate-300 hover:bg-white/5 hover:text-white"
          }`}
        >
          {active ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-2 left-0 hidden w-1 rounded-r-full bg-teal-400 md:block"
            />
          ) : null}
          <Icon
            name={item.icon}
            className={`h-5 w-5 ${active ? "text-teal-300" : "text-slate-400 group-hover:text-slate-200"}`}
          />
          {item.label}
        </Link>
      </li>
    );
  };
  const main = items.filter((i) => i.section === "main");
  const admin = items.filter((i) => i.section === "admin");

  return (
    <nav aria-label="Main navigation" className="overflow-x-auto">
      <ul className="flex gap-1 md:flex-col">{main.map(renderItem)}</ul>
      {admin.length > 0 ? (
        <>
          <p className="mt-7 hidden px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 md:block">
            Administration
          </p>
          <ul className="mt-1 flex gap-1 md:mt-2 md:flex-col">{admin.map(renderItem)}</ul>
        </>
      ) : null}
    </nav>
  );
}
