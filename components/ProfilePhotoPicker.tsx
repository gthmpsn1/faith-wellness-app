"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "./Avatar";
import { changeMyPhoto } from "@/app/actions/account";
import { shrinkPhoto } from "@/lib/shrink-photo";

/**
 * The Me tab's profile picture. Tapping it opens the phone's photo picker;
 * the chosen picture is shrunk in the browser (same as signup) and saved
 * as the new profile photo.
 */
export function ProfilePhotoPicker({ photoUrl, displayName }: { photoUrl: string; displayName: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(photoUrl);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    startTransition(async () => {
      const form = new FormData();
      form.set("photo", await shrinkPhoto(file));
      const res = await changeMyPhoto(form);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setUrl(res.data.photoUrl);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={isPending}
        className="relative rounded-full"
        aria-label="Change profile photo"
      >
        <span className={isPending ? "opacity-50" : ""}>
          <Avatar photoUrl={url} displayName={displayName} size={88} />
        </span>
        <span className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-green-600 text-white flex items-center justify-center shadow ring-2 ring-white">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8a2 2 0 0 1 2-2h2l1.5-2h7L17 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <circle cx="12" cy="13" r="3.5" />
          </svg>
        </span>
      </button>
      <p className="text-xs text-slate-500 mt-2">{isPending ? "Saving photo…" : "Tap your picture to change it"}</p>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />
    </div>
  );
}
