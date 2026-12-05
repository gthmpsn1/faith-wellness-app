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
 * "Monthly Challenge" — every day of the current calendar month as a
 * numbered circle, filled in green for each day this profile's Daily
 * Challenge (Water + Weight + Devotion) was completed. Unlike Daily/Weekly,
 * there's no personal target here: whoever in the household has the most
 * completed days when the month ends takes 1st place and earns the monthly
 * trophy (ties share it) — each month is its own race, with no carryover
 * from the month before.
 */
export function MonthlyChallenge({
  daysInMonth,
  today,
  completedDays,
}: {
  daysInMonth: number;
  today: number;
  completedDays: number[];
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
          Based on completing the Daily Challenge — 1st place each month earns a monthly trophy.
        </p>
      </div>

      <div className="px-5 py-4">
        <p className="text-xs font-semibold text-slate-500 mb-3">{monthName}</p>
        <div className="grid grid-cols-7 gap-2 place-items-center">
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => (
            <DayCircle key={day} day={day} done={done.has(day)} isToday={day === today} />
          ))}
        </div>
      </div>
    </div>
  );
}
