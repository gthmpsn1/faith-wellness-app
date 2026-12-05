"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { approvePinReset } from "@/app/actions/pin-reset";

export function ApproveResetButton({
  requestId,
  profileId,
}: {
  requestId: string;
  profileId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [done, setDone] = useState(false);

  if (done) {
    return <span className="text-sm text-green-700 font-medium">Reset ✓</span>;
  }

  return (
    <button
      onClick={() =>
        startTransition(async () => {
          const result = await approvePinReset(requestId, profileId);
          if (result.ok) {
            setDone(true);
            router.refresh();
          }
        })
      }
      disabled={isPending}
      className="text-sm font-semibold text-white bg-green-600 hover:bg-green-700 rounded-full px-4 py-1.5 transition disabled:opacity-60"
    >
      {isPending ? "Resetting…" : "Reset PIN"}
    </button>
  );
}
