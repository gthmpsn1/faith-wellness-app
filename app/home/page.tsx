import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { Avatar } from "@/components/Avatar";
import { LockButton } from "@/components/LockButton";

export const dynamic = "force-dynamic";

// Placeholder Home screen — Phase 1 only proves the profile/PIN system
// works end to end. Daily habits, weight chart, etc. land in Phase 2.
export default async function HomePage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-sm text-center">
        <Avatar photoUrl={profile.photo_url} displayName={profile.display_name} size={96} />
        <h1 className="text-xl font-bold mt-4">Welcome, {profile.display_name}!</h1>
        <p className="text-slate-600 mt-2">
          You're signed in. Daily habits, weigh-ins, and the rest of the app
          build on this profile in the next phase.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          {profile.is_admin && (
            <Link
              href="/admin"
              className="rounded-full bg-slate-800 text-white font-semibold px-6 py-3 shadow hover:bg-slate-900 transition"
            >
              Admin Screen
            </Link>
          )}
          <LockButton />
        </div>
      </div>
    </main>
  );
}
