"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AppIcon, type AppIconName } from "./AppIcon";

const TABS: { href: string; label: string; icon: AppIconName }[] = [
  { href: "/home", label: "Home", icon: "home" },
  { href: "/weight", label: "Progress", icon: "progress" },
  { href: "/leaderboard", label: "Leaderboard", icon: "all-time-leader" },
  { href: "/me", label: "Me", icon: "profile" },
];

/** 4-tab bottom nav: Home, Progress, Leaderboard, Me. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-20">
      <div className="max-w-sm mx-auto flex items-center justify-around px-4 py-2">
        {TABS.map((t) => {
          const active = pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex flex-col items-center gap-1 px-2 py-1 text-sm font-medium ${
                active ? "text-green-700" : "text-slate-400"
              }`}
            >
              <AppIcon name={t.icon} size={32} className={active ? "" : "opacity-40 grayscale"} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
