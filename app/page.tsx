import Link from "next/link";
import { listProfiles } from "@/lib/profiles";
import { Avatar } from "@/components/Avatar";

// Always reflects the current household's profiles — never prerendered.
export const dynamic = "force-dynamic";

export default async function ProfilePickerPage() {
  const profiles = await listProfiles();

  return (
    <main className="flex-1 flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-md text-center">
        <p className="text-sm font-medium text-green-700 tracking-wide uppercase">
          Thompson Family
        </p>
        <h1 className="text-2xl font-bold mt-1 mb-8">Faith &amp; Wellness Challenge</h1>

        {profiles.length === 0 ? (
          <p className="text-slate-600 mb-8">
            No profiles yet — add the first family member to get started.
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-6 mb-8">
            {profiles.map((p) => (
              <Link
                key={p.id}
                href={`/profiles/${p.id}/unlock`}
                className="flex flex-col items-center gap-2 group"
              >
                <Avatar photoUrl={p.photo_url} displayName={p.display_name} size={72} />
                <span className="text-sm font-medium group-hover:text-green-700">
                  {p.display_name}
                </span>
              </Link>
            ))}
          </div>
        )}

        <Link
          href="/signup"
          className="inline-block rounded-full bg-green-600 text-white font-semibold px-6 py-3 shadow hover:bg-green-700 transition"
        >
          + Add Family Member
        </Link>
      </div>
    </main>
  );
}
