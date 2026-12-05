import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "./AppIcon";

function StatusCircle({ done }: { done: boolean }) {
  return (
    <div
      className={`shrink-0 w-11 h-11 rounded-full border-2 bg-white flex items-center justify-center transition ${
        done ? "border-green-500" : "border-slate-200"
      }`}
    >
      {done && (
        <svg
          viewBox="0 0 24 24"
          className="w-6 h-6 text-green-600"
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
  );
}

/**
 * One row in the "Today's Challenges" checklist: icon tile, bold title,
 * gray instruction subtitle, an optional extra control (e.g. Weight's
 * Edit button), and a status circle on the right. The whole row is
 * tappable when `onTap` is given (Water/Devotion/Exercise); Weight passes
 * no onTap since its own Edit button opens a popup instead.
 */
export function ChallengeRow({
  icon,
  title,
  subtitle,
  done,
  onTap,
  extra,
}: {
  icon: AppIconName;
  title: string;
  subtitle: string;
  done: boolean;
  onTap?: () => void;
  extra?: ReactNode;
}) {
  const content = (
    <>
      <div className="shrink-0 w-14 h-14 rounded-2xl bg-green-50 flex items-center justify-center">
        <AppIcon name={icon} size={32} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-lg text-slate-900 leading-tight">{title}</p>
        <p className="text-sm text-slate-500 leading-tight mt-0.5">{subtitle}</p>
      </div>
      {extra}
      <StatusCircle done={done} />
    </>
  );

  if (onTap) {
    return (
      <button
        type="button"
        onClick={onTap}
        className="w-full flex items-center gap-3 px-5 py-4 text-left active:bg-slate-50 transition"
      >
        {content}
      </button>
    );
  }

  return <div className="w-full flex items-center gap-3 px-5 py-4">{content}</div>;
}
