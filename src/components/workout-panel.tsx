"use client";

import { useState, useTransition } from "react";
import {
  Activity,
  Check,
  Dumbbell,
  Footprints,
  HeartPulse,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";

import { Button, Card, Field } from "@/components/ui";
import { formatDateHuman, shiftISODate, toISODate } from "@/lib/date";
import { deleteWorkout, saveWorkout } from "@/lib/local/repo";
import type { Workout, WorkoutType } from "@/lib/local/types";
import { formatNumber, num } from "@/lib/utils";
import { WORKOUT_TYPES, estimateWorkoutKcal, workoutLabel } from "@/lib/workout";

const ICONS: Record<WorkoutType, typeof Dumbbell> = {
  strength: Dumbbell,
  cardio: HeartPulse,
  mobility: Activity,
  walk: Footprints,
  other: Activity,
};

function mondayOfToday() {
  const today = toISODate();
  const weekday = (new Date(`${today}T00:00:00`).getDay() + 6) % 7;
  return shiftISODate(today, -weekday);
}

export function WorkoutPanel({
  workouts,
  weightKg,
}: {
  workouts: Workout[];
  weightKg: number;
}) {
  const [date, setDate] = useState(toISODate());
  const [type, setType] = useState<WorkoutType>("strength");
  const [name, setName] = useState("");
  const [duration, setDuration] = useState("45");
  const [kcal, setKcal] = useState("");
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const suggested = estimateWorkoutKcal(type, num(duration), weightKg);
  const monday = mondayOfToday();
  const today = toISODate();
  const week = workouts.filter((workout) => workout.date >= monday && workout.date <= today);
  const weekMinutes = week.reduce((sum, workout) => sum + workout.durationMin, 0);
  const weekKcal = week.reduce((sum, workout) => sum + workout.kcal, 0);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveWorkout({
        date,
        type,
        name,
        durationMin: num(duration),
        kcal: kcal.trim() === "" ? suggested : num(kcal),
        note,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setName("");
      setDuration("45");
      setKcal("");
      setNote("");
      setMessage("Тренировка сохранена");
    });
  }

  return (
    <Card className="p-5">
      <div>
        <h2 className="font-semibold text-stone-900">Тренировки</h2>
        <p className="mt-0.5 text-xs text-stone-500">Расход калорий считается по типу и длительности.</p>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-white/50 px-2 py-2">
          <p className="text-[10px] uppercase tracking-wide text-stone-500">За неделю</p>
          <p className="font-semibold tabular-nums text-stone-900">{week.length}</p>
        </div>
        <div className="rounded-xl bg-white/50 px-2 py-2">
          <p className="text-[10px] uppercase tracking-wide text-stone-500">Минуты</p>
          <p className="font-semibold tabular-nums text-stone-900">{formatNumber(weekMinutes, 0)}</p>
        </div>
        <div className="rounded-xl bg-white/50 px-2 py-2">
          <p className="text-[10px] uppercase tracking-wide text-stone-500">Ккал</p>
          <p className="font-semibold tabular-nums text-kcal-ink">{formatNumber(weekKcal, 0)}</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Дата" htmlFor="workout-date">
          <input
            id="workout-date"
            type="date"
            value={date}
            max={today}
            onChange={(event) => setDate(event.target.value)}
            className="field"
            required
          />
        </Field>
        <Field label="Тип" htmlFor="workout-type">
          <select
            id="workout-type"
            value={type}
            onChange={(event) => setType(event.target.value as WorkoutType)}
            className="field"
          >
            {WORKOUT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Название" htmlFor="workout-name" hint="Необязательно">
          <input
            id="workout-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={workoutLabel(type)}
            className="field"
          />
        </Field>
        <Field label="Длительность, мин" htmlFor="workout-duration">
          <input
            id="workout-duration"
            type="number"
            min={1}
            max={600}
            step={1}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            className="field"
            required
          />
        </Field>
        <Field
          label="Потрачено, ккал"
          htmlFor="workout-kcal"
          hint={`Пусто — подставим ≈ ${formatNumber(suggested, 0)} ккал для ${formatNumber(weightKg, 1)} кг`}
          className="sm:col-span-2"
        >
          <input
            id="workout-kcal"
            type="number"
            min={0}
            step={1}
            value={kcal}
            onChange={(event) => setKcal(event.target.value)}
            placeholder={String(suggested)}
            className="field"
          />
        </Field>
        <Field label="Заметка" htmlFor="workout-note" className="sm:col-span-2">
          <input
            id="workout-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Например: ноги, 3 подхода приседаний"
            className="field"
          />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Сохранить тренировку
          </Button>
        </div>
      </form>

      {message ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          {message}
        </p>
      ) : null}
      {error ? <p className="mt-3 text-xs text-red-700">{error}</p> : null}

      {workouts.length > 0 ? (
        <div className="mt-4 border-t border-stone-100 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Последние</h3>
          <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto">
            {workouts.slice(0, 20).map((workout) => {
              const Icon = ICONS[workout.type];
              return (
                <li key={workout.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/40">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/60 text-stone-700">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">
                      {workout.name || workoutLabel(workout.type)}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      {formatDateHuman(workout.date)} · {workout.durationMin} мин · {formatNumber(workout.kcal, 0)} ккал
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Удалить тренировку"
                    onClick={() =>
                      startTransition(async () => {
                        await deleteWorkout(workout.id);
                      })
                    }
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition hover:bg-red-100 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
