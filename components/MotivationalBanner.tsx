import { LeafIcon } from "./Icons";

export function MotivationalBanner({ lbsLost }: { lbsLost: number }) {
  return (
    <div className="rounded-2xl bg-green-50 border border-green-200 p-3 flex items-center gap-3">
      <LeafIcon className="w-5 h-5 text-green-700 shrink-0" />
      <div>
        <p className="text-sm font-semibold text-green-800">
          You&apos;re {lbsLost.toFixed(1)} lb closer to your goal!
        </p>
        <p className="text-xs text-green-700">Staying consistent really pays off.</p>
      </div>
    </div>
  );
}
