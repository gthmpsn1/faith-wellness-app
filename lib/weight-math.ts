/** BMI from pounds and inches: 703 * lb / in^2 (standard imperial BMI formula). */
export function calcBmi(weightLb: number, heightIn: number): number {
  return (703 * weightLb) / (heightIn * heightIn);
}

/**
 * Projected date to reach the goal weight at the given weekly pace, or
 * null if there's no goal/pace set, the pace is non-positive, or the
 * goal has already been reached.
 */
export function calcTargetDate(
  currentWeightLb: number,
  goalWeightLb: number | null,
  weeklyPaceLb: number | null
): Date | null {
  if (!goalWeightLb || !weeklyPaceLb || weeklyPaceLb <= 0) return null;
  const lbsToLose = currentWeightLb - goalWeightLb;
  if (lbsToLose <= 0) return null;

  const weeksNeeded = lbsToLose / weeklyPaceLb;
  const days = Math.ceil(weeksNeeded * 7);
  const target = new Date();
  target.setDate(target.getDate() + days);
  return target;
}

/**
 * Percent of the way from starting weight to goal weight (0-100), for the
 * Home screen's progress ring. Distinct from "percent of body weight
 * lost" (used for milestones): this one is relative to how far this
 * person specifically set out to go. Null if there's no goal set, or the
 * goal isn't below the starting weight.
 */
export function calcProgressToGoalPct(
  startingWeightLb: number | null,
  currentWeightLb: number,
  goalWeightLb: number | null
): number | null {
  if (!startingWeightLb || !goalWeightLb) return null;
  const totalToLose = startingWeightLb - goalWeightLb;
  if (totalToLose <= 0) return null;
  const lostSoFar = startingWeightLb - currentWeightLb;
  return Math.max(0, Math.min(100, (lostSoFar / totalToLose) * 100));
}
