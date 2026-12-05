import Image from "next/image";

/** Icon names available in public/icons/ (the supplied designed icon set). */
export type AppIconName =
  | "home"
  | "progress"
  | "plan-calendar"
  | "profile"
  | "add"
  | "notifications"
  | "external-link"
  | "water"
  | "exercise"
  | "devotion-bible"
  | "completed"
  | "close"
  | "daily-trophy"
  | "weekly-trophy"
  | "monthly-trophy"
  | "all-time-leader"
  | "versus"
  | "streak"
  | "weight-scale"
  | "percent-to-goal"
  | "calendar-date"
  | "percent-lost"
  | "weight-history"
  | "bmi"
  | "waist-measurement";

/** Thin wrapper around next/image for the supplied designed icon set (public/icons/*.webp). */
export function AppIcon({
  name,
  size = 24,
  className,
}: {
  name: AppIconName;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={`/icons/${name}.webp`}
      alt=""
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size }}
    />
  );
}
