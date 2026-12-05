import { notFound } from "next/navigation";
import { getProfile } from "@/lib/profiles";
import { UnlockForm } from "@/components/UnlockForm";

export const dynamic = "force-dynamic";

export default async function UnlockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile(id);
  if (!profile) notFound();

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-xs text-center">
        <UnlockForm profileId={profile.id} displayName={profile.display_name} photoUrl={profile.photo_url} />
      </div>
    </main>
  );
}
