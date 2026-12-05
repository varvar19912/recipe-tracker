"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Flame, HardDrive, Loader2, ShieldCheck, Sparkles } from "lucide-react";

import { Button, Card, Field } from "@/components/ui";
import { createProfile } from "@/lib/local/repo";
import { useProfileState } from "@/lib/local/use-local";
import { formatNumber, num } from "@/lib/utils";

const PRESETS = [
  { label: "Похудение", kcal: 1700, protein: 140, fat: 55, carbs: 170 },
  { label: "Поддержание", kcal: 2200, protein: 150, fat: 70, carbs: 250 },
  { label: "Набор", kcal: 2800, protein: 160, fat: 90, carbs: 340 },
];

export default function OnboardingPage() {
  const router = useRouter();
  const state = useProfileState();
  const [name, setName] = useState("");
  const [goal, setGoal] = useState(PRESETS[1]);
  const [withExamples, setWithExamples] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.profile) router.replace("/dashboard/");
  }, [state, router]);

  if (state?.profile) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (goal.kcal < 800) {
      setError("Калории должны быть не меньше 800");
      return;
    }
    setPending(true);
    try {
      await createProfile({
        name,
        goal: { kcal: goal.kcal, protein: goal.protein, fat: goal.fat, carbs: goal.carbs },
        withExamples,
      });
      router.replace("/dashboard/");
    } catch {
      setError("Не удалось создать профиль. Попробуйте ещё раз.");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-6 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
          <Flame className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-stone-900">Добро пожаловать на кухню</h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Это приложение для одного человека на одном телефоне. Все данные останутся в памяти устройства.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-5">
        <Card className="p-5">
          <h2 className="text-base font-semibold text-stone-900">Как вас зовут?</h2>
          <p className="mt-0.5 text-xs text-stone-500">Имя нужно только для приветствия на главном экране.</p>
          <div className="mt-4">
            <Field label="Имя" htmlFor="profile-name">
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Например, Саша"
                className="field"
                autoComplete="given-name"
              />
            </Field>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-stone-900">Дневная норма</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            От этих значений считается остаток дня и подбор блюд. Потом можно изменить в настройках.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setGoal(preset)}
                className={
                  goal.label === preset.label
                    ? "rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white"
                    : "rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:border-emerald-300 hover:bg-emerald-50"
                }
              >
                {preset.label} · {preset.kcal} ккал
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <Field label="Калории, ккал" htmlFor="goal-kcal">
              <input
                id="goal-kcal"
                type="number"
                min={800}
                max={10000}
                step={10}
                value={goal.kcal}
                onChange={(event) => setGoal({ ...goal, kcal: num(event.target.value, 0) })}
                className="field"
                required
              />
            </Field>
            <div />
            <Field label="Белки, г" htmlFor="goal-protein">
              <input
                id="goal-protein"
                type="number"
                min={0}
                step={1}
                value={goal.protein}
                onChange={(event) => setGoal({ ...goal, protein: num(event.target.value, 0) })}
                className="field"
              />
            </Field>
            <Field label="Жиры, г" htmlFor="goal-fat">
              <input
                id="goal-fat"
                type="number"
                min={0}
                step={1}
                value={goal.fat}
                onChange={(event) => setGoal({ ...goal, fat: num(event.target.value, 0) })}
                className="field"
              />
            </Field>
            <Field label="Углеводы, г" htmlFor="goal-carbs">
              <input
                id="goal-carbs"
                type="number"
                min={0}
                step={1}
                value={goal.carbs}
                onChange={(event) => setGoal({ ...goal, carbs: num(event.target.value, 0) })}
                className="field"
              />
            </Field>
          </div>

          <p className="mt-3 text-xs text-stone-400">
            Из БЖУ получается {formatNumber(goal.protein * 4 + goal.fat * 9 + goal.carbs * 4, 0)} ккал.
          </p>
        </Card>

        <Card className="flex items-start gap-3 p-4">
          <input
            id="examples"
            type="checkbox"
            checked={withExamples}
            onChange={(event) => setWithExamples(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
          />
          <label htmlFor="examples" className="text-sm text-stone-600">
            <span className="flex items-center gap-1.5 font-medium text-stone-800">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Добавить 4 примера рецептов
            </span>
            <span className="mt-0.5 block text-xs text-stone-500">
              Их можно отредактировать или удалить. Базовые продукты добавятся в любом случае.
            </span>
          </label>
        </Card>

        {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flame className="h-4 w-4" />}
          {pending ? "Создаём…" : "Начать"}
        </Button>

        <div className="space-y-2 text-center text-xs text-stone-400">
          <p className="flex items-center justify-center gap-1.5">
            <HardDrive className="h-3.5 w-3.5" />
            Данные хранятся в памяти этого телефона и никуда не отправляются.
          </p>
          <p className="flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Сделайте резервную копию в настройках, чтобы не потерять их.
          </p>
        </div>
      </form>
    </div>
  );
}
