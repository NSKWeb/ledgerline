"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "Newsroom" },
  { href: "/new", label: "New story" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 sm:px-6">
      <header className="border-b-4 border-ink pb-4 pt-5">
        <div className="flex items-end justify-between gap-4">
          <Link href="/" className="group block">
            <h1 className="font-display text-4xl font-black leading-none tracking-tight text-ink sm:text-5xl">
              Ledger<span className="italic text-signal">line</span>
            </h1>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-ink-faint sm:text-[11px]">
              Press-release &amp; spec → newsroom converter
            </p>
          </Link>
          <div className="hidden text-right font-mono text-[10px] uppercase leading-relaxed tracking-wider text-ink-faint md:block">
            <p>Est. for Blogspot</p>
            <p>Vol. I — Issue {new Date().getFullYear()}</p>
          </div>
        </div>
        <nav className="mt-4 flex flex-wrap gap-2 border-t-2 border-ink pt-3">
          {NAV.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`border-2 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? "border-ink bg-ink text-paper"
                    : "border-ink bg-paper text-ink hover:bg-paper-deep"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 py-6">{children}</main>

      <footer className="border-t-2 border-ink py-4 text-center font-mono text-[10px] uppercase tracking-[0.2em] text-ink-faint">
        Ledgerline — write like a newsroom, publish like a blog
      </footer>
    </div>
  );
}
