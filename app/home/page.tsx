import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getTodayHabits, getCurrentStreak } from "@/app/actions/habits";
import { getWeightHistory, getFamilyRank } from "@/app/actions/weighin";
import { calcProgressToGoalPct } from "@/lib/weight-math";
import { timeOfDayGreeting } from "@/lib/dates";
import { ordinal } from "@/lib/format";
import { pickDailyVerse, bibleGatewayUrl } from "@/lib/verses";
import { Avatar } from "@/components/Avatar";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { VerseCard } from "@/components/VerseCard";
import { TrophyStatRow } from "@/components/TrophyStatRow";
import { ProgressRing } from "@/components/ProgressRing";
import { MotivationalBanner } from "@/components/MotivationalBanner";
import { StreakBanner } from "@/components/StreakBanner";
import { WeighInCard } from "@/components/WeighInCard";
import { WaterTracker } from "@/components/WaterTracker";
import { WorkoutTracker } from "@/components/WorkoutTracker";
import { DevotionCheckbox } from "@/components/DevotionCheckbox";
import { WeightChart } from "@/components/WeightChart";
import { AppIcon } from "@/components/AppIcon";

export const dynamic = "force-dynamic";

function StatRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-400">{icon}</span>
      <div className="flex-1 flex items-center justify-between">
        <span className="text-slate-500">{label}</span>
        <span className="font-semibold text-slate-800">{value}</span>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [habits, history, streak, familyRank] = await Promise.all([
    getTodayHabits(),
    getWeightHistory(),
    getCurrentStreak(),
    getFamilyRank(),
  ]);

  const lastPoint = history.points[history.points.length - 1];
  const lastWeightLb = lastPoint?.weightLb ?? null;
  const lbsLost =
    history.startingWeightLb && lastPoint ? history.startingWeightLb - lastPoint.weightLb : 0;
  const progressPct =
    lastPoint != null
      ? calcProgressToGoalPct(history.startingWeightLb, lastPoint.weightLb, history.goalWeightLb)
      : null;

  const verse = pickDailyVerse();
  const greeting = timeOfDayGreeting();

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28 bg-green-50 rounded-t-3xl -mt-px">
        <div className="w-full max-w-sm space-y-4">
          {/* Greeting row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={56} />
              <div>
                <p className="text-xs text-slate-500 leading-tight">{greeting},</p>
                <p className="font-bold text-xl text-slate-800 leading-tight">{profile.display_name}</p>
                {familyRank && (
                  <p className="text-xs font-semibold text-green-700 leading-tight mt-0.5">
                    {ordinal(familyRank.place)} Place
                  </p>
                )}
              </div>
            </div>
            <AppIcon name="notifications" size={24} className="shrink-0" />
          </div>

          {/* Daily verse */}
          <VerseCard text={verse.text} reference={verse.reference} url={bibleGatewayUrl(verse.reference)} />

          {/* Trophy stat row (stubbed until the Leaderboards phase) */}
          <TrophyStatRow />

          {/* Progress ring + quick stats, or a first-weigh-in prompt */}
          {lastPoint ? (
            <div id="quick-log" className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex items-center gap-4">
              <ProgressRing percent={progressPct ?? 0} label="to goal" />
              <div className="flex-1 space-y-2.5 text-sm">
                <StatRow
                  icon={<AppIcon name="weight-scale" size={16} />}
                  label="Current Weight"
                  value={`${lastWeightLb} lb`}
                />
                <StatRow
                  icon={<AppIcon name="percent-to-goal" size={16} />}
                  label="Goal Weight"
                  value={history.goalWeightLb ? `${history.goalWeightLb} lb` : "Not set"}
                />
                <StatRow
                  icon={<AppIcon name="calendar-date" size={16} />}
                  label="Weekly Goal"
                  value={history.weeklyPaceLb ? `Lose ${history.weeklyPaceLb} lb` : "Not set"}
                />
              </div>
            </div>
          ) : (
            <div id="quick-log" className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-sm text-slate-600">Log your first weigh-in below to start tracking your progress.</p>
            </div>
          )}

          <WeighInCard weighedInToday={habits.weighedInToday} lastWeightLb={lastWeightLb} />
          <WaterTracker initialCount={habits.waterCount} />
          <WorkoutTracker initialTaps={habits.workoutTaps} />
          <DevotionCheckbox initialDone={habits.devotionDone} />

          {lbsLost > 0 && <MotivationalBanner lbsLost={lbsLost} />}

          {history.points.length > 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-sm text-slate-700 flex items-center gap-1.5">
                  <AppIcon name="weight-history" size={16} />
                  Weight History
                </h3>
                <Link href="/weight" className="text-xs font-medium text-green-700 hover:text-green-800">
                  See all →
                </Link>
              </div>
              <WeightChart points={history.points} goalWeightLb={history.goalWeightLb} />
            </div>
          )}

          {streak > 0 && <StreakBanner days={streak} />}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
