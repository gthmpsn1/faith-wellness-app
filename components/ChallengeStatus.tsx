import { AppIcon } from "./AppIcon";

/** "Challenge completed" / "Not completed" status line shown under each daily action item. */
export function ChallengeStatus({ done }: { done: boolean }) {
  return (
    <p
      className={`flex items-center gap-1.5 text-xs font-semibold mt-2 ${
        done ? "text-green-600" : "text-slate-400"
      }`}
    >
      <AppIcon name={done ? "completed" : "close"} size={16} />
      {done ? "Challenge completed" : "Not completed"}
    </p>
  );
}
