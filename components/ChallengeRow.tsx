import type { ReactNode } from "react";
import { AppIcon, type AppIconName } from "./AppIcon";

/**
 * Done → green ring + checkmark. Not done but partway (0 < progress < 1,
 * e.g. Water at 1 of 4 bottles) → a donut-style ring filled that much of
 * the way around, no checkmark yet. Otherwise → a plain empty ring.
 */
function StatusCircle({ done, progress }: { done: boolean; progress?: number }) {
  if (done) {
    return (
      <div className="shrink-0 w-11 h-11 rounded-full border-2 border-green-500 bg-white flex items-center justify-center">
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
      </div>
    );
  }

  if (progress && progress > 0) {
    return (
      <div
        className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
        style={{ background: `conic-gradient(#22c55e ${progress * 360}deg, #e2e8f0 0deg)` }}
      >
        <div className="w-[34px] h-[34px] rounded-full bg-white" />
      </div>
    );
  }

  return <div className="shrink-0 w-11 h-11 rounded-full border-2 border-slate-200 bg-white" />;
}

/**
 * One row in the "Today's Challenges" checklist: icon tile, bold title,
 * gray instruction subtitle, an optional extra control (e.g. Weight's
 * Edit button), and a status circle on the right. The whole row is
 * tappable when `onTap` is given (Water/Devotion); Weight passes no
 * onTap since its own Edit button opens a popup instead.
 */
export function ChallengeRow({
  icon,
  title,
  subtitle,
  done,
  progress,
  onTap,
  extra,
}: {
  icon: AppIconName;
  title: string;
  subtitle: string;
  done: boolean;
  progress?: number;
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
      <StatusCircle done={done} progress={progress} />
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
