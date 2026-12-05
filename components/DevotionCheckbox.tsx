"use client";

import { useState, useTransition } from "react";
import { setDevotionDone } from "@/app/actions/habits";
import { AppIcon } from "./AppIcon";
import { ChallengeStatus } from "./ChallengeStatus";

/**
 * Single daily check-off: "I did my devotion today." Styled to match the
 * Water/Exercise icon tiles (one tile instead of a row of several). Resets
 * daily.
 */
export function DevotionCheckbox({ initialDone }: { initialDone: boolean }) {
  const [done, setDone] = useState(initialDone);
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !done;
    setDone(next);
    startTransition(async () => {
      await setDevotionDone(next);
    });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
          <AppIcon name="devotion-bible" size={16} />
          Devotion
        </h3>
        <span className="text-xs text-slate-500">{done ? "Done today" : "Not yet today"}</span>
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={isPending}
          aria-label={done ? "Undo devotion" : "Log devotion"}
          className={`w-20 aspect-square rounded-2xl flex items-center justify-center border-2 transition ${
            done ? "bg-green-100 border-green-400" : "bg-white border-slate-200"
          }`}
        >
          <AppIcon name="devotion-bible" size={28} className={done ? "" : "opacity-25 grayscale"} />
        </button>
      </div>
      <ChallengeStatus done={done} />
    </div>
  );
}
