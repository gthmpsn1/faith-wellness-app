"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resetMyData, deleteMyAccount, changeMyPin } from "@/app/actions/account";

function ConfirmBox({
  word,
  warning,
  button,
  onConfirm,
  onCancel,
}: {
  word: string;
  warning: string;
  button: string;
  onConfirm: (text: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-6" onClick={onCancel}>
      <div className="w-full max-w-xs rounded-2xl bg-white p-5 shadow-xl space-y-3" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-bold text-lg text-red-700">This can&apos;t be undone</h3>
        <p className="text-sm text-slate-600">{warning}</p>
        <label className="block text-xs text-slate-500">
          Type <span className="font-bold text-slate-800">{word}</span> to confirm
          <input
            type="text"
            autoCapitalize="characters"
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base"
          />
        </label>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 rounded-full border border-slate-300 text-slate-600 font-semibold py-2 text-sm">
            Cancel
          </button>
          <button
            type="button"
            disabled={isPending || text.trim().toUpperCase() !== word}
            onClick={() =>
              startTransition(async () => {
                const err = await onConfirm(text);
                if (err) setError(err);
              })
            }
            className="flex-1 rounded-full bg-red-600 text-white font-semibold py-2 text-sm disabled:opacity-40"
          >
            {isPending ? "Working…" : button}
          </button>
        </div>
      </div>
    </div>
  );
}

/** "Reset my data" and, at the very bottom, "Delete account". Each person can only do these for themselves. */
export function ResetDataButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-2">
      <h3 className="font-bold text-base text-slate-800">Start over</h3>
      <p className="text-xs text-slate-500">
        Clears all your weigh-ins, daily check-offs, milestones, trophies and About me info, as if today is your first
        day. Your name, photo and PIN stay.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-full border border-red-300 text-red-700 font-semibold py-2 text-sm"
      >
        {done ? "Your data was reset ✓" : "Reset my data"}
      </button>
      {open && (
        <ConfirmBox
          word="RESET"
          button="Reset my data"
          warning="All your weigh-ins, daily check-offs, milestones, trophies and About me info (goal weight, height, age, sex, weekly pace) will be erased for good."
          onCancel={() => setOpen(false)}
          onConfirm={async (text) => {
            const result = await resetMyData(text);
            if (!result.ok) return result.error;
            setOpen(false);
            setDone(true);
            router.refresh();
            return null;
          }}
        />
      )}
    </div>
  );
}

export function DeleteAccountButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <div className="pt-2">
      <button type="button" onClick={() => setOpen(true)} className="w-full text-center text-sm font-semibold text-red-600 underline">
        Delete account
      </button>
      {open && (
        <ConfirmBox
          word="DELETE"
          button="Delete forever"
          warning="Your profile, photo and everything you've logged will be removed from the app completely."
          onCancel={() => setOpen(false)}
          onConfirm={async (text) => {
            const result = await deleteMyAccount(text);
            if (!result.ok) return result.error;
            router.push("/");
            return null;
          }}
        />
      )}
    </div>
  );
}

/** "Change PIN" — opens inline: new PIN, confirm it, save. */
export function ChangePinCard() {
  const [open, setOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const pinInput = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base tracking-[0.4em] text-center";
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 space-y-3">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          setSaved(false);
          setError(null);
        }}
        className="w-full flex items-center justify-between font-semibold text-slate-700"
      >
        <span>{saved ? "PIN changed ✓" : "Change PIN"}</span>
        <span className="text-slate-400">{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="space-y-3">
          <label className="block text-xs text-slate-500">
            New PIN
            <input type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => setPin(digits(e.target.value))} className={pinInput} />
          </label>
          <label className="block text-xs text-slate-500">
            Confirm new PIN
            <input type="password" inputMode="numeric" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(digits(e.target.value))} className={pinInput} />
          </label>
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="button"
            disabled={isPending || pin.length !== 4 || confirm.length !== 4}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const result = await changeMyPin(pin, confirm);
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                setPin("");
                setConfirm("");
                setOpen(false);
                setSaved(true);
              })
            }
            className="w-full rounded-full bg-green-600 text-white font-semibold py-2 text-sm disabled:opacity-50"
          >
            {isPending ? "Saving…" : "Save new PIN"}
          </button>
        </div>
      )}
    </div>
  );
}
