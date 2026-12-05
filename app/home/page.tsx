import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getTodayHabits } from "@/app/actions/habits";
import { getWeightHistory } from "@/app/actions/weighin";
import { Avatar } from "@/components/Avatar";
import { LockButton } from "@/components/LockButton";
import { WeighInCard } from "@/components/WeighInCard";
import { WaterTracker } from "@/components/WaterTracker";
import { WorkoutTracker } from "@/components/WorkoutTracker";
import { DevotionCheckbox } from "@/components/DevotionCheckbox";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [habits, history] = await Promise.all([getTodayHabits(), getWeightHistory()]);
  const lastPoint = history.points[history.points.length - 1];
  const lastWeightLb = lastPoint?.weightLb ?? null;
  const percentLost =
    history.startingWeightLb && lastPoint
      ? Math.max(0, ((history.startingWeightLb - lastPoint.weightLb) / history.startingWeightLb) * 100)
      : 0;

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={56} />
            <div>
              <h1 className="font-bold text-lg leading-tight">{profile.display_name}</h1>
              {lastPoint && (
                <p className="text-xs text-slate-500">
                  {percentLost > 0 ? `${percentLost.toFixed(1)}% lost so far` : "Keep going!"}
                </p>
              )}
            </div>
          </div>
          {profile.is_admin && (
            <Link href="/admin" className="text-sm font-medium text-slate-600 hover:text-slate-900">
              Admin
            </Link>
          )}
        </div>

        <div className="space-y-4">
          <WeighInCard weighedInToday={habits.weighedInToday} lastWeightLb={lastWeightLb} />
          <WaterTracker initialCount={habits.waterCount} />
          <WorkoutTracker initialTaps={habits.workoutTaps} />
          <DevotionCheckbox initialDone={habits.devotionDone} />
        </div>

        <div className="mt-8 flex items-center justify-between">
          <Link href="/weight" className="text-sm font-semibold text-green-700 hover:text-green-800">
            Weight &amp; Goals →
          </Link>
          <LockButton />
        </div>
      </div>
    </main>
  );
}
