import { FlameIcon, ChevronRightIcon } from "./Icons";

export function StreakBanner({ days }: { days: number }) {
  return (
    <div className="rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 text-white p-4 flex items-center gap-3 shadow-sm">
      <FlameIcon className="w-7 h-7 shrink-0" />
      <div className="flex-1">
        <p className="font-bold">{days}-Day Streak</p>
        <p className="text-xs text-white/90">Great consistency! Keep it up!</p>
      </div>
      <ChevronRightIcon className="w-5 h-5" />
    </div>
  );
}
