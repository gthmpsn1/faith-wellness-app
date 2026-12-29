import { formatWeight } from "@/lib/format";

type Milestone = { pct: number; earnedAt: string };

/**
 * "Milestones" — one earned every 1% of starting body weight lost
 * (locked in at end-of-day; see app/actions/milestones.ts). Leads with
 * how many lbs still stand between today's weight and the next one, then
 * lists every milestone already earned as a badge.
 */
export function MilestonesCard({
  startingWeightLb,
  currentWeightLb,
  milestones,
}: {
  startingWeightLb: number | null;
  currentWeightLb: number | null;
  milestones: Milestone[];
}) {
  const maxEarnedPct = milestones.length > 0 ? milestones[milestones.length - 1].pct : 0;
  // Reached today but not locked in yet (that happens overnight)?
  const reachedPct =
    startingWeightLb != null && currentWeightLb != null && startingWeightLb > 0
      ? Math.floor(((startingWeightLb - currentWeightLb) / startingWeightLb) * 100)
      : 0;
  const pendingPct = reachedPct > maxEarnedPct ? reachedPct : null;
  const nextPct = Math.max(maxEarnedPct, reachedPct) + 1;
  const targetWeightLb =
    startingWeightLb != null ? startingWeightLb * (1 - nextPct / 100) : null;
  const lbsToGo =
    currentWeightLb != null && targetWeightLb != null
      ? Math.max(0, currentWeightLb - targetWeightLb)
      : null;

  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-indigo-700">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Milestones</h3>
        <p className="text-sm text-indigo-100 mt-0.5">Earn one every 1% of your starting weight lost.</p>
      </div>

      <div className="px-5 py-4 space-y-4">
        {lbsToGo != null ? (
          <div className="flex items-center gap-3">
            <div className="shrink-0 w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl">
              🏅
            </div>
            <div>
              <p className="font-bold text-lg text-slate-900 leading-tight">
                {formatWeight(lbsToGo)} lbs to your {nextPct}% milestone
              </p>
              {pendingPct != null && (
                <p className="text-sm text-green-700 leading-tight mt-0.5">
                  You reached {pendingPct}%! It locks in tonight.
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Log your first weigh-in to start earning milestones.
          </p>
        )}

        {milestones.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2">Earned so far</p>
            <div className="flex flex-wrap gap-2">
              {[...milestones].reverse().map((m) => (
                <span
                  key={m.pct}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-800"
                >
                  🏅 {m.pct}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
