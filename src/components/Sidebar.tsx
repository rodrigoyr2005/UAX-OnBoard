"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
          className={`block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium ${
            active ? "bg-accent-700 text-white" : "text-slate-200 hover:bg-navy-800 hover:text-white"
          }`}
        >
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
          <p className="mt-6 hidden px-3 text-xs font-semibold uppercase tracking-wider text-slate-300 md:block">
            Administration
          </p>
          <ul className="mt-1 flex gap-1 md:mt-2 md:flex-col">{admin.map(renderItem)}</ul>
        </>
      ) : null}
    </nav>
  );
}
