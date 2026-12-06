import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getPendingPinResetCount } from "@/app/actions/pin-reset";
import { getWeightHistory } from "@/app/actions/weighin";
import { Avatar } from "@/components/Avatar";
import { LockButton } from "@/components/LockButton";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { GoalsForm } from "@/components/GoalsForm";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [pendingCount, history] = await Promise.all([
    profile.is_admin ? getPendingPinResetCount() : Promise.resolve(0),
    getWeightHistory(),
  ]);

  const latest = history.points[history.points.length - 1];

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-6 pb-28">
        <div className="w-full max-w-sm space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col items-center text-center">
            <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={88} />
            <h1 className="font-bold text-lg mt-3">{profile.display_name}</h1>
            {profile.is_admin && (
              <span className="mt-1 text-xs font-medium text-amber-700 bg-amber-100 rounded-full px-2.5 py-0.5">
                Admin
              </span>
            )}
          </div>

          {profile.is_admin && (
            <Link
              href="/admin"
              className="flex items-center justify-between rounded-2xl bg-white border border-slate-200 shadow-sm p-4"
            >
              <span className="font-semibold text-slate-700">Admin Screen</span>
              {pendingCount > 0 && (
                <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
          )}

          <GoalsForm
            initialGoalWeightLb={history.goalWeightLb}
            initialWeeklyPaceLb={history.weeklyPaceLb}
          />

          {latest?.waistIn != null && (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
              <h3 className="font-bold text-base text-slate-800 mb-1.5">Body Stats</h3>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Waist</span>
                <span className="font-bold text-slate-800">{latest.waistIn}&quot;</span>
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <span className="font-semibold text-slate-700">Not you?</span>
            <LockButton />
          </div>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
