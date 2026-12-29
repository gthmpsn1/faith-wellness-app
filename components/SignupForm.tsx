"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createProfile } from "@/app/actions/profile";

const MAX_PHOTO_PX = 800;

/**
 * Phone photos are often 3-10 MB, which is over what the server will take
 * in one request. Shrink to at most 800px on the long side as a JPEG
 * (usually well under 300 KB) before sending. Falls back to the original
 * file if the browser can't decode it.
 */
async function shrinkPhoto(file: File): Promise<File> {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const scale = Math.min(1, MAX_PHOTO_PX / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function SignupForm({ householdId }: { householdId: string }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }
    setPreview(URL.createObjectURL(file));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    if (!preview) {
      setError("A profile photo is required to sign up.");
      return;
    }

    startTransition(async () => {
      const photo = formData.get("photo");
      if (photo instanceof File && photo.size > 0) {
        formData.set("photo", await shrinkPhoto(photo));
      }
      const result = await createProfile(formData);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/home");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="householdId" value={householdId} />

      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-28 h-28 rounded-full border-2 border-dashed border-green-400 flex items-center justify-center overflow-hidden bg-green-50 hover:bg-green-100 transition"
        >
          {preview ? (
            <Image src={preview} alt="Preview" width={112} height={112} className="object-cover w-full h-full" />
          ) : (
            <span className="text-green-700 text-sm font-medium px-2 text-center">
              Add Photo
              <br />
              (required)
            </span>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          name="photo"
          accept="image/*"
          required
          onChange={handlePhotoChange}
          className="hidden"
        />
      </div>

      <div>
        <label htmlFor="displayName" className="block text-sm font-medium mb-1">
          Your name
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          required
          maxLength={60}
          className="w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="e.g. Gabriel"
        />
      </div>

      <div>
        <label htmlFor="pin" className="block text-sm font-medium mb-1">
          Choose a 4-digit PIN
        </label>
        <input
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          required
          className="w-full rounded-lg border border-slate-300 px-4 py-2.5 tracking-[0.5em] text-center text-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="••••"
        />
        <p className="text-xs text-slate-500 mt-1">
          This protects your profile from other family members — keep it
          simple, Gabriel can reset it if you forget.
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-full bg-green-600 text-white font-semibold px-6 py-3 shadow hover:bg-green-700 transition disabled:opacity-60"
      >
        {isPending ? "Creating profile…" : "Join"}
      </button>
    </form>
  );
}
