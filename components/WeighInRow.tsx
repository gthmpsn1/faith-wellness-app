"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { logWeighIn } from "@/app/actions/weighin";
import { ChallengeRow } from "./ChallengeRow";

/**
 * Weight challenge row. No weight number shown here — tapping Edit opens a
 * small popup to log today's weigh-in, and the row's status circle just
 * reflects whether today's weigh-in is in. (The actual number still shows
 * on the Weight Loss Goal card and the Weight & Goals screen.)
 */
export function WeighInRow({
  weighedInToday,
  lastWeightLb,
}: {
  weighedInToday: boolean;
  lastWeightLb: number | null;
}) {
  const router = useRouter();
  const [done, setDone] = useState(weighedInToday);
  const [open, setOpen] = useState(false);
  const [weight, setWeight] = useState(lastWeightLb != null ? String(lastWeightLb) : "");
  const [showWaist, setShowWaist] = useState(false);
  const [waist, setWaist] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // useState's initial value is only read on mount — if this component
  // stays mounted across a day rollover (e.g. the tab is left open
  // overnight) a stale "done" would never clear on its own even though
  // the server is correctly computing a fresh `weighedInToday` for the
  // new day. Re-sync whenever the server sends an updated value.
  useEffect(() => {
    setDone(weighedInToday);
  }, [weighedInToday]);

  useEffect(() => {
    setWeight(lastWeightLb != null ? String(lastWeightLb) : "");
  }, [lastWeightLb]);

  function save() {
    const weightLb = parseFloat(weight);
    if (!weightLb || weightLb < 50 || weightLb > 600) {
      setError("Enter a weight between 50 and 600 lbs.");
      return;
    }
    const waistIn = showWaist && waist ? parseFloat(waist) : undefined;
    setError(null);
    startTransition(async () => {
      const result = await logWeighIn({ weightLb, waistIn });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone(true);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <ChallengeRow
        icon="weight-scale"
        title="Weight"
        subtitle="Log today's weigh-in."
        done={done}
        extra={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 flex items-center gap-1.5 rounded-full bg-green-100 text-green-700 font-semibold text-sm px-3.5 py-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            Edit
          </button>
        }
      />

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-6"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-lg text-slate-800 mb-3">Log today&apos;s weight</h3>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              autoFocus
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="Weight (lbs)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base"
            />

            {!showWaist ? (
              <button
                type="button"
                onClick={() => setShowWaist(true)}
                className="text-xs text-slate-500 underline mt-2"
              >
                + Add waist measurement
              </button>
            ) : (
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
                placeholder="Waist (inches)"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-base"
              />
            )}

            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}

            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 rounded-full border border-slate-300 text-slate-600 font-semibold py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={save}
                disabled={isPending}
                className="flex-1 rounded-full bg-green-600 text-white font-semibold py-2 text-sm hover:bg-green-700 transition disabled:opacity-60"
              >
                {isPending ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
