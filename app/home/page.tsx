import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profiles";
import { getTodayHabits } from "@/app/actions/habits";
import { getWeightHistory, getFamilyRank } from "@/app/actions/weighin";
import { getTrophyCounts, getWeeklyProgress, getMonthlyProgress } from "@/app/actions/trophies";
import { calcProgressToGoalPct } from "@/lib/weight-math";
import { timeOfDayGreeting } from "@/lib/dates";
import { ordinal, formatWeight } from "@/lib/format";
import { pickDailyVerse, bibleGatewayUrl } from "@/lib/verses";
import { Avatar } from "@/components/Avatar";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { VerseCard } from "@/components/VerseCard";
import { TrophyStatRow } from "@/components/TrophyStatRow";
import { ProgressRing } from "@/components/ProgressRing";
import { DailyChallenges } from "@/components/DailyChallenges";
import { WeeklyChallenges } from "@/components/WeeklyChallenges";
import { MonthlyChallenge } from "@/components/MonthlyChallenge";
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
    <div className="flex items-center gap-3">
      {icon}
      <div className="flex-1">
        <p className="text-xs text-slate-500 leading-tight">{label}</p>
        <p className="font-bold text-lg text-slate-900 leading-tight">{value}</p>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [habits, history, familyRank, trophies, weeklyProgress, monthlyProgress] = await Promise.all([
    getTodayHabits(),
    getWeightHistory(),
    getFamilyRank(),
    getTrophyCounts(),
    getWeeklyProgress(),
    getMonthlyProgress(),
  ]);

  const lastPoint = history.points[history.points.length - 1];
  const lastWeightLb = lastPoint?.weightLb ?? null;
  const progressPct =
    lastPoint != null
      ? calcProgressToGoalPct(history.startingWeightLb, lastPoint.weightLb, history.goalWeightLb)
      : null;

  const verse = pickDailyVerse();
  const greeting = timeOfDayGreeting();

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-5 pb-28">
        <div className="w-full max-w-sm space-y-2.5">
          {/* Greeting row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={56} />
              <div>
                <p className="text-base text-slate-500 leading-tight">{greeting},</p>
                <p className="font-bold text-3xl text-slate-800 leading-tight">{profile.display_name}</p>
                {familyRank && (
                  <p className="text-xs font-semibold text-green-700 leading-tight mt-0.5">
                    {ordinal(familyRank.place)} Place
                  </p>
                )}
              </div>
            </div>
            <AppIcon name="notifications" size={48} className="shrink-0" />
          </div>

          {/* Daily verse */}
          <VerseCard text={verse.text} reference={verse.reference} url={bibleGatewayUrl(verse.reference)} />

          {/* Trophy stat row — Daily/Weekly/Monthly computed live; Versus/All-Time still stubbed */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-3">
            <h3 className="font-bold text-base text-slate-800 px-1 mb-2">My Trophies</h3>
            <TrophyStatRow values={[trophies.daily, trophies.weekly, trophies.monthly, 0, 0]} bare />
          </div>

          {/* Progress ring + quick stats, or a first-weigh-in prompt */}
          {lastPoint ? (
            <div id="quick-log" className="rounded-2xl bg-white border border-slate-200 shadow-sm px-4 py-2.5">
              <h3 className="font-bold text-base text-slate-800 mb-1.5">My Weight Loss Goal</h3>
              <div className="flex items-center gap-4">
                <ProgressRing percent={progressPct ?? 0} label="to goal" />
                <div className="flex-1 space-y-2.5 text-sm">
                  <StatRow
                    icon={<AppIcon name="weight-scale" size={56} />}
                    label="Current Weight"
                    value={`${formatWeight(lastWeightLb!)} lb`}
                  />
                  <StatRow
                    icon={<AppIcon name="percent-to-goal" size={56} />}
                    label="Goal Weight"
                    value={history.goalWeightLb ? `${formatWeight(history.goalWeightLb)} lb` : "Not set"}
                  />
                  <StatRow
                    icon={<AppIcon name="calendar-date" size={56} />}
                    label="Weekly Goal"
                    value={history.weeklyPaceLb ? `Lose ${formatWeight(history.weeklyPaceLb)} lb` : "Not set"}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div id="quick-log" className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 text-center">
              <p className="text-sm text-slate-600">Log your first weigh-in below to start tracking your progress.</p>
            </div>
          )}

          <DailyChallenges
            waterCount={habits.waterCount}
            weighedInToday={habits.weighedInToday}
            lastWeightLb={lastWeightLb}
            devotionDone={habits.devotionDone}
          />

          <WeeklyChallenges
            waterDays={weeklyProgress.waterDays}
            weightDays={weeklyProgress.weightDays}
            devotionDays={weeklyProgress.devotionDays}
            dailyTarget={weeklyProgress.dailyTarget}
            workoutTaps={weeklyProgress.workoutTaps}
          />

          <MonthlyChallenge
            daysInMonth={monthlyProgress.daysInMonth}
            today={monthlyProgress.today}
            completedDays={monthlyProgress.completedDays}
          />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
