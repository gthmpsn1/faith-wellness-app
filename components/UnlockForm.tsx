"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { unlockProfile, setNewPinAfterReset } from "@/app/actions/profile";
import { requestPinReset } from "@/app/actions/pin-reset";
import { Avatar } from "@/components/Avatar";

export function UnlockForm({
  profileId,
  displayName,
  photoUrl,
}: {
  profileId: string;
  displayName: string;
  photoUrl: string;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"enter-pin" | "set-new-pin" | "reset-sent">("enter-pin");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      if (mode === "set-new-pin") {
        const result = await setNewPinAfterReset({ profileId, newPin: pin });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        router.push("/home");
        return;
      }

      const result = await unlockProfile({ profileId, pin });
      if (!result.ok) {
        setError(result.error);
        setPin("");
        return;
      }
      if (result.data.needsNewPin) {
        setMode("set-new-pin");
        setPin("");
        return;
      }
      router.push("/home");
    });
  }

  function handleForgotPin() {
    startTransition(async () => {
      await requestPinReset(profileId);
      setMode("reset-sent");
    });
  }

  return (
    <>
      <div className="flex flex-col items-center gap-3 mb-6">
        <Avatar photoUrl={photoUrl} displayName={displayName} size={88} />
        <h1 className="text-lg font-bold">{displayName}</h1>
      </div>

      {mode === "reset-sent" ? (
        <p className="text-sm text-slate-600">
          Gabriel's been notified. Once he resets your PIN, come back here and
          you'll be asked to set a new one.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "set-new-pin" && (
            <p className="text-sm text-green-700 mb-1">
              Your PIN was reset — choose a new one.
            </p>
          )}
          <input
            type="password"
            inputMode="numeric"
            pattern="\d{4}"
            maxLength={4}
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 tracking-[0.6em] text-center text-xl focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="••••"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={isPending || pin.length !== 4}
            className="w-full rounded-full bg-green-600 text-white font-semibold px-6 py-3 shadow hover:bg-green-700 transition disabled:opacity-60"
          >
            {mode === "set-new-pin" ? "Set PIN" : "Unlock"}
          </button>

          {mode === "enter-pin" && (
            <button
              type="button"
              onClick={handleForgotPin}
              disabled={isPending}
              className="text-sm text-slate-500 underline mt-2"
            >
              Forgot PIN?
            </button>
          )}
        </form>
      )}
    </>
  );
}
