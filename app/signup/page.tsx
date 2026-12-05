import { getOrCreateHousehold } from "@/lib/profiles";
import { SignupForm } from "@/components/SignupForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const household = await getOrCreateHousehold();

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-xl font-bold mb-1">Join the Challenge</h1>
        <p className="text-slate-600 text-sm mb-6">
          A photo is required so everyone shows up as themselves, not a blank
          avatar.
        </p>
        <SignupForm householdId={household.id} />
      </div>
    </main>
  );
}
