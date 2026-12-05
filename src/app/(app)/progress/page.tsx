"use client";

import { useLiveQuery } from "dexie-react-hooks";

import { PageHeader } from "@/components/ui";
import { WeightPanel } from "@/components/weight-panel";
import { WorkoutPanel } from "@/components/workout-panel";
import { getProfile, listWeights, listWorkouts } from "@/lib/local/repo";

export default function ProgressPage() {
  const data = useLiveQuery(async () => {
    const [profile, weights, workouts] = await Promise.all([
      getProfile(),
      listWeights(),
      listWorkouts(),
    ]);
    return { profile, weights, workouts };
  }, []);

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-stone-200/70" />
        <div className="h-72 animate-pulse rounded-2xl bg-stone-200/50" />
        <div className="h-72 animate-pulse rounded-2xl bg-stone-200/40" />
      </div>
    );
  }

  const latest = data.weights[data.weights.length - 1];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Прогресс"
        description="Вес и тренировки. Всё хранится только на этом устройстве."
      />

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <WeightPanel
          entries={data.weights}
          goalWeight={data.profile?.goalWeight ?? null}
        />
        <WorkoutPanel workouts={data.workouts} weightKg={latest?.kg ?? 70} />
      </div>
    </div>
  );
}
