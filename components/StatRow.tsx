import type { ReactNode } from "react";

/** Icon tile + label/value pair — used on the "My Weight Loss Goal" card wherever it appears. */
export function StatRow({
  icon,
  label,
  value,
  muted = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      {icon}
      <div className="flex-1">
        <p className="text-xs text-slate-500 leading-tight">{label}</p>
        <p
          className={
            muted
              ? "font-semibold text-sm text-amber-700 leading-tight"
              : "font-bold text-lg text-slate-900 leading-tight"
          }
        >
          {value}
        </p>
      </div>
    </div>
  );
}
