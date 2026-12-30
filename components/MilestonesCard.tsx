import { formatWeight } from "@/lib/format";

/**
 * "Milestones" — one for every 1% of starting weight lost, judged by the
 * latest weigh-in. Gaining weight back takes the higher ones away until
 * they're won back, so the count always matches where you are today.
 */
export function MilestonesCard({
  startingWeightLb,
  currentWeightLb,
}: {
  startingWeightLb: number | null;
  currentWeightLb: number | null;
}) {
  const pctLost =
    startingWeightLb != null && currentWeightLb != null && startingWeightLb > 0
      ? ((startingWeightLb - currentWeightLb) / startingWeightLb) * 100
      : null;
  const earned = pctLost != null ? Math.max(0, Math.floor(pctLost)) : 0;
  const nextPct = earned + 1;
  const lbsToGo =
    startingWeightLb != null && currentWeightLb != null
      ? Math.max(0, currentWeightLb - startingWeightLb * (1 - nextPct / 100))
      : null;

  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-indigo-700">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Milestones</h3>
        <p className="text-sm text-indigo-100 mt-0.5">
          One for every 1% of your starting weight lost. Gain it back and you&apos;ll need to win it back.
        </p>
      </div>

      <div className="px-5 py-4 space-y-4">
        {lbsToGo != null ? (
          <div className="flex items-center gap-3">
            <div className="shrink-0 w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl">🏅</div>
            <p className="font-bold text-lg text-slate-900 leading-tight">
              {formatWeight(lbsToGo)} lbs to your {nextPct}% milestone
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Log your first weigh-in to start earning milestones.</p>
        )}

        {earned > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-2">Held right now</p>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: earned }, (_, i) => earned - i).map((pct) => (
                <span
                  key={pct}
                  className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-semibold text-indigo-800"
                >
                  🏅 {pct}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
