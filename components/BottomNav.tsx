"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon } from "./AppIcon";

/**
 * 5-tab bottom nav: Home, Progress, a raised glowing "Versus" center
 * button (head-to-head match-up — not built yet, links to a coming-soon
 * placeholder), Plan, and Me. Plan has no screen yet (Libraries/Today's
 * Wellness Plan is a later build phase) so it's shown disabled.
 */
export function BottomNav() {
  const pathname = usePathname();

  const tabClass = (active: boolean) =>
    `flex flex-col items-center gap-1 px-2 py-1 text-sm font-medium ${
      active ? "text-green-700" : "text-slate-400"
    }`;
  const iconClass = (active: boolean) => (active ? "" : "opacity-40 grayscale");

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-20">
      <div className="max-w-sm mx-auto flex items-center justify-between px-4 py-2">
        <Link href="/home" className={tabClass(pathname === "/home")}>
          <AppIcon name="home" size={32} className={iconClass(pathname === "/home")} />
          Home
        </Link>

        <Link href="/weight" className={tabClass(pathname === "/weight")}>
          <AppIcon name="progress" size={32} className={iconClass(pathname === "/weight")} />
          Progress
        </Link>

        <Link
          href="/versus"
          aria-label="Versus"
          className="relative -mt-7 flex flex-col items-center justify-center gap-0.5 w-20 h-20 rounded-full bg-green-600 text-white shadow-[0_0_0_6px_rgba(22,163,74,0.2),0_6px_16px_rgba(22,163,74,0.5)]"
        >
          <AppIcon name="versus" size={36} />
          <span className="text-xs font-bold">Versus</span>
        </Link>

        <span
          aria-disabled="true"
          title="Coming soon"
          className="flex flex-col items-center gap-1 px-2 py-1 text-sm font-medium text-slate-300"
        >
          <AppIcon name="plan-calendar" size={32} className="opacity-40 grayscale" />
          Plan
        </span>

        <Link href="/me" className={tabClass(pathname === "/me")}>
          <AppIcon name="profile" size={32} className={iconClass(pathname === "/me")} />
          Me
        </Link>
      </div>
    </nav>
  );
}
