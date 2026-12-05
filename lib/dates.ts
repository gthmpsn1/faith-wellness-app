/**
 * Date helpers for daily/weekly habit tracking.
 *
 * "Today" is the Thompson family's own Pacific calendar date (not the
 * server's local time, and not UTC) — this is a single-family app, not a
 * multi-region one, and features like end-of-day milestone lock-in (see
 * app/api/cron/lock-milestones) depend on a day boundary that actually
 * matches when the family's day ends.
 */

const FAMILY_TIMEZONE = "America/Los_Angeles";

function pacificDateString(date: Date): string {
  // en-CA formats as YYYY-MM-DD directly, no reassembly needed.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FAMILY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** Today's date (Pacific calendar day) as YYYY-MM-DD. */
export function todayDateString(): string {
  return pacificDateString(new Date());
}

/** Adds (or, with a negative value, subtracts) whole days to a YYYY-MM-DD date string. */
export function addDaysToDateString(dateString: string, days: number): string {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Yesterday's Pacific calendar date — the day that just ended at Pacific
 * midnight. Used by the end-of-day milestone lock-in cron, which runs
 * shortly after that boundary.
 */
export function yesterdayDateString(): string {
  return addDaysToDateString(todayDateString(), -1);
}

/** First day of the month containing the given YYYY-MM-DD date, as YYYY-MM-DD. */
export function monthStartDateString(dateString: string): string {
  return `${dateString.slice(0, 7)}-01`;
}

/** Number of days (28-31) in the month containing the given YYYY-MM-DD date. */
export function daysInMonthForDateString(dateString: string): number {
  const [year, month] = dateString.split("-").map(Number);
  // Day 0 of next month rolls back to the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Monday of the ISO week containing the given YYYY-MM-DD date, as YYYY-MM-DD. */
export function weekStartDateString(dateString: string): string {
  const d = new Date(`${dateString}T00:00:00Z`);
  const day = d.getUTCDay(); // 0 = Sunday ... 6 = Saturday
  const diff = day === 0 ? 6 : day - 1; // days since Monday
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}

/**
 * Normalizes a date/timestamp column value to a plain YYYY-MM-DD string.
 * The Postgres driver parses `date`/`timestamptz` columns into JS `Date`
 * objects, not strings — rendering one of those directly as a JSX child
 * throws ("Objects are not valid as a React child"), so every date read
 * back from the database for display goes through this first.
 */
export function toDateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/**
 * "Good morning/afternoon/evening" based on the Thompson family's own
 * timezone (Pacific) rather than wherever the serverless function
 * happens to run — this is a single-family app, not a multi-region one.
 */
export function timeOfDayGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "America/Los_Angeles",
    }).format(new Date())
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
