function DayCircle({ day, done, isToday }: { day: number; done: boolean; isToday: boolean }) {
  return (
    <div
      className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
        done
          ? "bg-green-500 text-white"
          : isToday
            ? "border-2 border-amber-500 text-slate-700"
            : "border-2 border-slate-200 text-slate-400"
      }`}
    >
      {day}
    </div>
  );
}

/**
 * "Monthly Challenge" — every day of the current month as a numbered
 * circle, green for each completed Daily Challenge. Completing 20 in the
 * month earns the monthly trophy (against yourself, not a race).
 */
export function MonthlyChallenge({
  daysInMonth,
  today,
  completedDays,
  needed,
}: {
  daysInMonth: number;
  today: number;
  completedDays: number[];
  needed: number;
}) {
  const done = new Set(completedDays);
  const monthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
    timeZone: "America/Los_Angeles",
  }).format(new Date());

  return (
    <div className="rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
      <div className="px-5 py-5 bg-black">
        <h3 className="font-extrabold text-2xl text-white leading-tight">Monthly Challenge</h3>
        <p className="text-sm text-slate-300 mt-0.5">
          Complete {needed} Daily Challenges this month to earn the monthly trophy.
        </p>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-baseline justify-between mb-3">
          <p className="text-xs font-semibold text-slate-500">{monthName}</p>
          <p className="text-xs font-semibold text-slate-700">
            {completedDays.length >= needed
              ? "Monthly trophy earned! 🏆"
              : `${completedDays.length} of ${needed} done`}
          </p>
        </div>
        <div className="grid grid-cols-7 gap-2 place-items-center">
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
            <DayCircle key={day} day={day} done={done.has(day)} isToday={day === today} />
          ))}
        </div>
      </div>
    </div>
  );
}
