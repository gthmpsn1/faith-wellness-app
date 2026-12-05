import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/profiles";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { AppIcon } from "@/components/AppIcon";

export const dynamic = "force-dynamic";

/** Head-to-head match-up feature — not built yet, placeholder landing spot. */
export default async function VersusPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/");

  return (
    <div className="flex-1 flex flex-col">
      <AppHeader />
      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-28 text-center">
        <AppIcon name="versus" size={96} className="mb-4" />
        <h1 className="font-bold text-xl text-slate-800">Versus Match-Up</h1>
        <p className="text-sm text-slate-500 mt-2 max-w-xs">
          Head-to-head challenges between family members are coming in a future update.
        </p>
      </main>
      <BottomNav />
    </div>
  );
}
