import Image from "next/image";

export type TrophyRank = 1 | 2 | 3 | null; // null = "everyone else" (green)

const RANK_STYLES: Record<"1" | "2" | "3" | "other", { ring: string; label: string }> = {
  "1": { ring: "ring-yellow-400", label: "🥇" },
  "2": { ring: "ring-slate-300", label: "🥈" },
  "3": { ring: "ring-amber-600", label: "🥉" },
  other: { ring: "ring-green-500", label: "" },
};

/**
 * Family avatar with a trophy-rank badge: gold for 1st, silver for 2nd,
 * bronze for 3rd, green for everyone else — computed from All-Time total
 * trophy count once the Leaderboards phase is built. Defaults to green
 * (rank=null) until that data exists.
 */
export function Avatar({
  photoUrl,
  displayName,
  rank = null,
  size = 64,
}: {
  photoUrl: string;
  displayName: string;
  rank?: TrophyRank;
  size?: number;
}) {
  const style = rank && rank <= 3 ? RANK_STYLES[String(rank) as "1" | "2" | "3"] : RANK_STYLES.other;

  return (
    <div className="relative inline-block" style={{ width: size, height: size }}>
      <div
        className={`relative rounded-full overflow-hidden ring-4 ${style.ring}`}
        style={{ width: size, height: size }}
      >
        <Image
          src={photoUrl}
          alt={displayName}
          fill
          sizes={`${size}px`}
          className="object-cover"
        />
      </div>
      {style.label && (
        <span
          className="absolute -bottom-1 -right-1 text-sm leading-none bg-white rounded-full p-0.5 shadow"
          aria-label={`Rank ${rank}`}
        >
          {style.label}
        </span>
      )}
    </div>
  );
}
