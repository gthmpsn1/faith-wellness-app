import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentProfile } from "@/lib/profiles";
import { listPendingPinResets } from "@/app/actions/pin-reset";
import { Avatar } from "@/components/Avatar";
import { ApproveResetButton } from "@/components/ApproveResetButton";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");
  if (!profile.is_admin) redirect("/home");

  const pending = await listPendingPinResets();

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-md">
        <Link
          href="/home"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4"
        >
          ← Home
        </Link>
        <h1 className="text-xl font-bold mb-6">Admin</h1>

        <section>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="font-semibold">PIN Reset Requests</h2>
            {pending.length > 0 && (
              <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full">
                {pending.length}
              </span>
            )}
          </div>

          {pending.length === 0 ? (
            <p className="text-sm text-slate-500">No pending requests.</p>
          ) : (
            <ul className="space-y-3">
              {pending.map((r) => (
                <li
                  key={r.requestId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar photoUrl={r.photoUrl} displayName={r.displayName} size={40} />
                    <span className="font-medium">{r.displayName}</span>
                  </div>
                  <ApproveResetButton requestId={r.requestId} profileId={r.profileId} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
