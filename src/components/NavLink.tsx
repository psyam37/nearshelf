"use client";
// A header link that highlights itself on its own page. It needs the current
// URL, which only the browser knows, so this small part is a Client Component.

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-2 sm:px-3 sm:py-1.5 text-sm font-medium press ${
        active
          ? "bg-surface text-brand-700 shadow-card ring-1 ring-line dark:text-brand-300"
          : "text-muted hover:bg-surface-2 hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}
