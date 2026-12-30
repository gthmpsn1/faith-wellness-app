import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { getPendingPinResetCount } from "@/app/actions/pin-reset";
import { getWeightHistory } from "@/app/actions/weighin";
import { ProfilePhotoPicker } from "@/components/ProfilePhotoPicker";
import { LockButton } from "@/components/LockButton";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { AboutMeForm } from "@/components/AboutMeForm";
import { ResetDataButton, DeleteAccountButton, ChangePinCard } from "@/components/DangerZone";

export const dynamic = "force-dynamic";

export default async function MePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  const [pendingCount, history] = await Promise.all([
    profile.is_admin ? getPendingPinResetCount() : Promise.resolve(0),
    getWeightHistory(),
  ]);


  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center px-4 pt-6 pb-28">
        <div className="w-full max-w-sm space-y-4">
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col items-center text-center">
            <ProfilePhotoPicker photoUrl={profile.photo_url} displayName={profile.display_name} />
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

          <AboutMeForm
            initial={{
              displayName: profile.display_name,
              startingWeightLb: history.startingWeightLb,
              startDate: history.points[0]?.loggedDate ?? null,
              updatedAt: profile.updated_at ? new Date(profile.updated_at).toISOString() : null,
              goalWeightLb: history.goalWeightLb,
              heightIn: history.heightIn,
              age: profile.age == null ? null : Number(profile.age),
              sex: profile.sex ?? null,
              weeklyPaceLb: history.weeklyPaceLb,
            }}
          />

          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex items-center justify-between">
            <span className="font-semibold text-slate-700">Not you?</span>
            <LockButton />
          </div>

          <ChangePinCard />
          <ResetDataButton />
          <DeleteAccountButton />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
