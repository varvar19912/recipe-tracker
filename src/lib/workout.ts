import type { WorkoutType } from "@/lib/local/types";

export const WORKOUT_TYPES: {
  value: WorkoutType;
  label: string;
  met: number;
}[] = [
  { value: "strength", label: "Силовая", met: 5 },
  { value: "cardio", label: "Кардио", met: 8 },
  { value: "mobility", label: "Растяжка", met: 2.5 },
  { value: "walk", label: "Прогулка", met: 3.5 },
  { value: "other", label: "Другое", met: 4 },
];

export function workoutLabel(type: WorkoutType) {
  return WORKOUT_TYPES.find((item) => item.value === type)?.label ?? "Тренировка";
}

export function workoutMet(type: WorkoutType) {
  return WORKOUT_TYPES.find((item) => item.value === type)?.met ?? 4;
}

/** Приблизительный расход калорий по MET, длительности и весу. */
export function estimateWorkoutKcal(type: WorkoutType, minutes: number, weightKg: number) {
  if (minutes <= 0 || weightKg <= 0) return 0;
  return Math.round((workoutMet(type) * 3.5 * weightKg * minutes) / 200);
}
