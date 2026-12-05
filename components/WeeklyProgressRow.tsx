import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "./AppIcon";

/** A row of N check-slot circles — filled (green check) up to `filled`, empty after. */
function Slots({ total, filled }: { total: number; filled: number }) {
  return (
    <div className="flex gap-1.5 flex-wrap mt-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 ${
            i < filled ? "border-green-500 bg-green-50" : "border-slate-200 bg-white"
          }`}
        >
          {i < filled && (
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-green-600"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * One row on the Weekly Challenges card: icon tile, title, instruction
 * subtitle, and a row of check-slots (one per day/tap needed for the
 * weekly target) instead of a Mon-Sun calendar grid. Tappable when onTap
 * is given (Exercise); the Daily Challenges progress row is read-only.
 */
export function WeeklyProgressRow({
  icon,
  title,
  subtitle,
  total,
  filled,
  onTap,
  extra,
}: {
  icon: AppIconName;
  title: string;
  subtitle: string;
  total: number;
  filled: number;
  onTap?: () => void;
  extra?: ReactNode;
}) {
  const content = (
    <>
      <div className="shrink-0 w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center">
        <AppIcon name={icon} size={32} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-bold text-lg text-slate-900 leading-tight">{title}</p>
          {extra}
        </div>
        <p className="text-sm text-slate-500 leading-tight mt-0.5">{subtitle}</p>
        <Slots total={total} filled={filled} />
      </div>
    </>
  );

  if (onTap) {
    return (
      <button
        type="button"
        onClick={onTap}
        className="w-full flex items-start gap-3 px-5 py-4 text-left active:bg-slate-50 transition"
      >
        {content}
      </button>
    );
  }

  return <div className="w-full flex items-start gap-3 px-5 py-4">{content}</div>;
}
