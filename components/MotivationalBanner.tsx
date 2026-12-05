import { AppIcon } from "./AppIcon";

export function MotivationalBanner({ lbsLost }: { lbsLost: number }) {
  return (
    <div className="rounded-2xl bg-green-50 border border-green-200 p-3 flex items-center gap-3">
      <AppIcon name="percent-lost" size={22} className="shrink-0" />
      <div>
        <p className="text-sm font-semibold text-green-800">
          You&apos;re {lbsLost.toFixed(1)} lb closer to your goal!
        </p>
        <p className="text-xs text-green-700">Staying consistent really pays off.</p>
      </div>
    </div>
  );
}
