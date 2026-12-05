"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, ChartIcon, ClipboardIcon, UserIcon, PlusIcon } from "./Icons";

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

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-20">
      <div className="max-w-sm mx-auto flex items-center justify-between px-4 py-2">
        <Link href="/home" className={tabClass(pathname === "/home")}>
          <HomeIcon className="w-6 h-6" />
          Home
        </Link>

        <Link href="/weight" className={tabClass(pathname === "/weight")}>
          <ChartIcon className="w-6 h-6" />
          Progress
        </Link>

        <Link
          href="/home#quick-log"
          aria-label="Quick log"
          className="relative -mt-6 flex items-center justify-center w-14 h-14 rounded-full bg-green-600 text-white shadow-lg shadow-green-600/30"
        >
          <PlusIcon className="w-7 h-7" />
        </Link>

        <span
          aria-disabled="true"
          title="Coming soon"
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-xs font-medium text-slate-300"
        >
          <ClipboardIcon className="w-6 h-6" />
          Plan
        </span>

        <Link href="/me" className={tabClass(pathname === "/me")}>
          <UserIcon className="w-6 h-6" />
          Me
        </Link>
      </div>
    </nav>
  );
}
