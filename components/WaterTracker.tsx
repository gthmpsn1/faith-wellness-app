"use client";

import { useState, useTransition } from "react";
import { setWaterCount } from "@/app/actions/habits";
import { DropletIcon } from "./Icons";

/**
 * 4 water-bottle icons. Tapping an unfilled bottle fills up through it;
 * tapping an already-filled one undoes back down to it — so one gesture
 * both logs a finished bottle and corrects a mis-tap. Resets daily.
 */
export function WaterTracker({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();

  function tap(index: number) {
    const target = index < count ? index : index + 1;
    setCount(target);
    startTransition(async () => {
      await setWaterCount(target);
    });
  }

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
          <DropletIcon className="w-4 h-4 text-sky-500" />
          Water
        </h3>
        <span className="text-xs text-slate-500">{count}/4 bottles</span>
      </div>
      <div className="flex gap-3">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            disabled={isPending}
            aria-label={`${i < count ? "Undo" : "Log"} bottle ${i + 1}`}
            className={`flex-1 aspect-square rounded-2xl flex items-center justify-center border-2 transition ${
              i < count
                ? "bg-sky-100 border-sky-400 text-sky-500"
                : "bg-white border-slate-200 text-slate-300"
            }`}
          >
            <DropletIcon className="w-6 h-6" />
          </button>
        ))}
      </div>
    </div>
  );
}
