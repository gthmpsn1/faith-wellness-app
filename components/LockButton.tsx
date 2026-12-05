"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { lockProfile } from "@/app/actions/profile";

export function LockButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() =>
        startTransition(async () => {
          await lockProfile();
          router.push("/");
        })
      }
      disabled={isPending}
      className="text-sm text-slate-500 underline"
    >
      Switch profile
    </button>
  );
}
