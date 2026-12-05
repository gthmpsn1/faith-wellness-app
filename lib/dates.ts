/**
 * Date helpers for daily/weekly habit tracking.
 *
 * Everything here uses UTC calendar dates rather than the server's local
 * time, so a day boundary doesn't quietly shift if a serverless function
 * happens to run in a different region. (A future phase could store each
 * profile's own timezone if the family wants exact local-midnight
 * rollovers — not needed yet.)
 */

/** Today's date as YYYY-MM-DD. */
export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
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
