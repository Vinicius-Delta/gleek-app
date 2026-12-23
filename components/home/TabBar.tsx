"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import { MOTION_SPRINGS } from "@/lib/motion";

const icon = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const tabs = [
  {
    label: "Home",
    href: "/",
    isActive: (pathname: string) => pathname === "/",
    icon: <path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1Z" />,
  },
  {
    label: "Songs",
    href: "/songs",
    isActive: (pathname: string) => pathname === "/songs" || pathname.startsWith("/songs/"),
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3" />
        <path d="M12 6.5A5.5 5.5 0 0 0 6.5 12" />
      </>
    ),
  },
  {
    label: "Episodes",
    href: "/episodes",
    isActive: (pathname: string) => pathname === "/episodes" || pathname.startsWith("/episodes/"),
    icon: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="3" />
        <path d="m8 3 4 4 4-4" />
      </>
    ),
  },
];

/** Floating three-item tab bar linking Home, Songs, and Episodes across App Router routes. */
export function TabBar() {
  const pathname = usePathname() || "/";

  return (
    <nav
      aria-label="Main"
      // Named so view transitions leave the bar anchored while page content slides (see globals.css).
      style={{ viewTransitionName: "tab-bar" }}
      className="fixed bottom-3.5 left-1/2 z-30 grid h-16 w-[calc(100%-32px)] max-w-[398px] -translate-x-1/2 grid-cols-3 gap-1 rounded-full bg-ink p-1.5 shadow-[3px_3px_0_rgb(26_18_8/0.35)]"
    >
      {tabs.map((t) => {
        const current = t.isActive(pathname);
        return (
          <Link
            key={t.label}
            href={t.href}
            aria-current={current ? "page" : undefined}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[12px] font-semibold transition-colors duration-150 ${
              current ? "text-white" : "text-panel hover:bg-white/10"
            }`}
          >
            {/* One shared pill that glides to whichever tab is active. */}
            {current && (
              <m.span
                layoutId="tab-bar-pill"
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-accent"
                transition={MOTION_SPRINGS.snappy}
              />
            )}
            <span className="relative flex flex-col items-center justify-center gap-0.5">
              <svg {...icon}>{t.icon}</svg>
              {t.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
