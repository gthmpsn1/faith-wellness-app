"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon } from "./AppIcon";

/**
 * 5-tab bottom nav matching the mockup: Home, Progress, a center quick-log
 * button, Plan, and Me. Plan has no screen yet (Libraries/Today's Wellness
 * Plan is a later build phase) so it's shown disabled rather than linking
 * somewhere half-built.
 */
export function BottomNav() {
  const pathname = usePathname();

  const tabClass = (active: boolean) =>
    `flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium ${
      active ? "text-green-700" : "text-slate-400"
    }`;
  const iconClass = (active: boolean) => (active ? "" : "opacity-40 grayscale");

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-20">
      <div className="max-w-sm mx-auto flex items-center justify-between px-4 py-2">
        <Link href="/home" className={tabClass(pathname === "/home")}>
          <AppIcon name="home" size={24} className={iconClass(pathname === "/home")} />
          Home
        </Link>

        <Link href="/weight" className={tabClass(pathname === "/weight")}>
          <AppIcon name="progress" size={24} className={iconClass(pathname === "/weight")} />
          Progress
        </Link>

        <Link href="/home#quick-log" aria-label="Quick log" className="relative -mt-6">
          <AppIcon name="add" size={56} />
        </Link>

        <span
          aria-disabled="true"
          title="Coming soon"
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-300"
        >
          <AppIcon name="plan-calendar" size={24} className="opacity-40 grayscale" />
          Plan
        </span>

        <Link href="/me" className={tabClass(pathname === "/me")}>
          <AppIcon name="profile" size={24} className={iconClass(pathname === "/me")} />
          Me
        </Link>
      </div>
    </nav>
  );
}
