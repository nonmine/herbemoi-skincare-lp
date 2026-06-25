import { differenceInDays, addDays } from "date-fns";

export type GoalProgress = {
  currentWeight: number;
  targetWeight: number;
  remaining: number;
  progressPercent: number;
  weeklyTargetKg: number | null;
  predictedDate: Date | null;
  onTrack: boolean | null;
};

export function computeGoalProgress(
  currentWeight: number,
  targetWeight: number,
  startWeight: number,
  targetDeadline: Date | null,
  weeklyTargetKg: number | null
): GoalProgress {
  const totalToLose = startWeight - targetWeight;
  const done = startWeight - currentWeight;
  const remaining = Math.round((currentWeight - targetWeight) * 10) / 10;
  const progressPercent =
    totalToLose <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((done / totalToLose) * 100)));

  let predictedDate: Date | null = null;
  let onTrack: boolean | null = null;

  if (targetDeadline && weeklyTargetKg && weeklyTargetKg > 0) {
    const daysLeft = differenceInDays(targetDeadline, new Date());
    const weeksLeft = daysLeft / 7;
    const neededPerWeek = remaining / Math.max(weeksLeft, 0.1);
    onTrack = neededPerWeek <= weeklyTargetKg * 1.15;
    const weeksNeeded = remaining / weeklyTargetKg;
    predictedDate = addDays(new Date(), Math.ceil(weeksNeeded * 7));
  }

  return {
    currentWeight,
    targetWeight,
    remaining,
    progressPercent,
    weeklyTargetKg,
    predictedDate,
    onTrack,
  };
}
