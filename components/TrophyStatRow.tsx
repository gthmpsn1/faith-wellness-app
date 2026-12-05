import { TrophyIcon } from "./Icons";

const STATS = ["Daily", "Weekly", "Monthly", "All-Time Leading"] as const;

/**
 * Matches the mockup's icon-and-number row. Stubbed at 0 until the
 * Leaderboards phase computes real trophy counts (weekly/monthly/
 * all-time winners per category) — the layout is real, the numbers
 * aren't yet.
 */
export function TrophyStatRow({ values = [0, 0, 0, 0] }: { values?: [number, number, number, number] }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-3 grid grid-cols-4 gap-1 text-center">
      {STATS.map((label, i) => (
        <div key={label}>
          <TrophyIcon className="w-5 h-5 text-amber-500 mx-auto" />
          <p className="font-bold text-slate-800 text-sm mt-1">{values[i]}</p>
          <p className="text-[10px] text-slate-500 leading-tight">{label}</p>
        </div>
      ))}
    </div>
  );
}
