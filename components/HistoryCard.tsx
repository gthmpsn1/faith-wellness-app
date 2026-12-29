"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveDay, type DayRecord } from "@/app/actions/history";
import { formatWeight } from "@/lib/format";

function longDate(d: string) {
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${d}T00:00:00Z`)
  );
}

const inputClass = "w-full rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-800 bg-white";

function DayEditor({
  record,
  today,
  isNew,
  onDone,
  lookup,
}: {
  record: DayRecord;
  today: string;
  isNew: boolean;
  onDone: () => void;
  lookup?: (date: string) => DayRecord | undefined;
}) {
  const router = useRouter();
  const [date, setDate] = useState(record.date);
  const [weight, setWeight] = useState(record.weightLb != null ? String(record.weightLb) : "");
  const [water, setWater] = useState(record.waterCount);
  const [devotion, setDevotion] = useState(record.devotionDone);
  const [exercise, setExercise] = useState(record.exerciseDone);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Picking a day that already has entries loads them, so nothing is wiped.
  function pickDate(d: string) {
    setDate(d);
    const existing = lookup?.(d);
    setWeight(existing?.weightLb != null ? String(existing.weightLb) : "");
    setWater(existing?.waterCount ?? 0);
    setDevotion(existing?.devotionDone ?? false);
    setExercise(existing?.exerciseDone ?? false);
  }

  function save() {
    setError(null);
    const weightLb = weight.trim() ? parseFloat(weight) : null;
    if (weightLb != null && (!weightLb || weightLb < 50 || weightLb > 600)) {
      setError("Enter a weight between 50 and 600 lbs, or leave it blank.");
      return;
    }
    startTransition(async () => {
      const result = await saveDay({ date, weightLb, waterCount: water, devotionDone: devotion, exerciseDone: exercise });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onDone();
      router.refresh();
    });
  }

  return (
    <div className="px-4 py-3 bg-green-50 space-y-3">
      {isNew ? (
        <label className="block text-xs text-slate-500">
          Date
          <input type="date" max={today} value={date} onChange={(e) => pickDate(e.target.value)} className={`mt-1 ${inputClass}`} />
        </label>
      ) : (
        <p className="font-semibold text-sm text-slate-800">{longDate(record.date)}</p>
      )}
      <label className="block text-xs text-slate-500">
        Weight (lbs, leave blank for none)
        <input type="number" inputMode="decimal" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} className={`mt-1 ${inputClass}`} />
      </label>
      <label className="block text-xs text-slate-500">
        Water bottles
        <select value={water} onChange={(e) => setWater(Number(e.target.value))} className={`mt-1 ${inputClass}`}>
          {[0, 1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n} of 4
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-4 text-sm text-slate-700">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={devotion} onChange={(e) => setDevotion(e.target.checked)} className="w-5 h-5" />
          Devotion
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={exercise} onChange={(e) => setExercise(e.target.checked)} className="w-5 h-5" />
          Exercise
        </label>
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onDone} className="flex-1 rounded-full border border-slate-300 text-slate-600 font-semibold py-2 text-sm bg-white">
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={isPending}
          className="flex-1 rounded-full bg-green-600 text-white font-semibold py-2 text-sm disabled:opacity-60"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}

/**
 * "History" — every day logged, newest first: weight, water, devotion,
 * exercise. Tap a day to fix it; "Add a past day" fills in one that was
 * missed (for example, a starting weight from before the app).
 */
export function HistoryCard({ days, today }: { days: DayRecord[]; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const firstWeighIn = [...days].reverse().find((d) => d.weightLb != null)?.date ?? null;
  const visible = showAll ? days : days.slice(0, 14);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-4 pt-3 pb-2 flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-base text-slate-800">History</h3>
          <p className="text-xs text-slate-500">Tap a day to fix it. Newest first.</p>
        </div>
        {!adding && (
          <button
            type="button"
            onClick={() => {
              setAdding(true);
              setOpen(null);
            }}
            className="shrink-0 rounded-full bg-green-100 text-green-700 font-semibold text-xs px-3 py-1.5"
          >
            + Add a past day
          </button>
        )}
      </div>

      {adding && (
        <DayEditor
          record={
            days.find((d) => d.date === today) ?? {
              date: today,
              weightLb: null,
              waterCount: 0,
              devotionDone: false,
              exerciseDone: false,
            }
          }
          today={today}
          isNew
          lookup={(date) => days.find((d) => d.date === date)}
          onDone={() => setAdding(false)}
        />
      )}

      <div className="grid grid-cols-[1fr_4.5rem_3rem_2.5rem_2.5rem] gap-1 px-4 py-1.5 text-[11px] font-semibold text-slate-500 border-t border-slate-100">
        <span>Date</span>
        <span className="text-right">Weight</span>
        <span className="text-center">Water</span>
        <span className="text-center">Dev.</span>
        <span className="text-center">Ex.</span>
      </div>

      {days.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-slate-500">Nothing logged yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {visible.map((d) => (
            <li key={d.date}>
              <button
                type="button"
                onClick={() => {
                  setOpen(open === d.date ? null : d.date);
                  setAdding(false);
                }}
                className="w-full grid grid-cols-[1fr_4.5rem_3rem_2.5rem_2.5rem] gap-1 items-center px-4 py-2 text-left text-sm active:bg-slate-50"
              >
                <span className="text-slate-700">
                  {new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(
                    new Date(`${d.date}T00:00:00Z`)
                  )}
                  {d.date === firstWeighIn && (
                    <span className="ml-1.5 text-[10px] font-bold text-indigo-700 bg-indigo-50 rounded-full px-1.5 py-0.5">Start</span>
                  )}
                </span>
                <span className="text-right font-semibold text-slate-900">{d.weightLb != null ? formatWeight(d.weightLb) : "–"}</span>
                <span className="text-center text-slate-700">{d.waterCount}/4</span>
                <span className="text-center">{d.devotionDone ? "✓" : "–"}</span>
                <span className="text-center">{d.exerciseDone ? "✓" : "–"}</span>
              </button>
              {open === d.date && <DayEditor record={d} today={today} isNew={false} onDone={() => setOpen(null)} />}
            </li>
          ))}
        </ul>
      )}

      {days.length > 14 && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="w-full py-2 text-xs font-semibold text-green-700 border-t border-slate-100"
        >
          {showAll ? "Show fewer" : `Show all ${days.length} days`}
        </button>
      )}
    </div>
  );
}
