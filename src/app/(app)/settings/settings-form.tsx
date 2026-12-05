"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Save } from "lucide-react";

import { Button, Card, Field } from "@/components/ui";
import { updateGoal } from "@/lib/local/repo";
import { formatNumber, num } from "@/lib/utils";

const PRESETS = [
  { label: "Похудение", kcal: 1700, protein: 140, fat: 55, carbs: 170 },
  { label: "Поддержание", kcal: 2200, protein: 150, fat: 70, carbs: 250 },
  { label: "Набор", kcal: 2800, protein: 160, fat: 90, carbs: 340 },
];

export function SettingsForm({
  initial,
}: {
  initial: { kcal: number; protein: number; fat: number; carbs: number };
}) {
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<{ ok?: boolean; error?: string }>({});
  const [kcal, setKcal] = useState(initial.kcal);
  const [protein, setProtein] = useState(initial.protein);
  const [fat, setFat] = useState(initial.fat);
  const [carbs, setCarbs] = useState(initial.carbs);

  const macroKcal = protein * 4 + fat * 9 + carbs * 4;
  const diff = Math.round(macroKcal - kcal);
  const mismatch = Math.abs(diff) > Math.max(kcal * 0.08, 60);
  const totalParts = protein * 4 + fat * 9 + carbs * 4 || 1;

  function applyPreset(preset: (typeof PRESETS)[number]) {
    setKcal(preset.kcal);
    setProtein(preset.protein);
    setFat(preset.fat);
    setCarbs(preset.carbs);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setState({});
    startTransition(async () => {
      const result = await updateGoal({ kcal, protein, fat, carbs });
      setState(result);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Card className="p-5">
        <h2 className="text-base font-semibold text-stone-900">Дневная норма</h2>
        <p className="mt-0.5 text-xs text-stone-500">
          От этих значений считается остаток дня и подбор блюд.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {preset.label} · {preset.kcal} ккал
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Калории, ккал" htmlFor="goal-kcal">
            <input
              id="goal-kcal"
              type="number"
              min={800}
              max={10000}
              step={10}
              value={kcal}
              onChange={(event) => setKcal(num(event.target.value, 0))}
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
              value={protein}
              onChange={(event) => setProtein(num(event.target.value, 0))}
              className="field"
            />
          </Field>
          <Field label="Жиры, г" htmlFor="goal-fat">
            <input
              id="goal-fat"
              type="number"
              min={0}
              step={1}
              value={fat}
              onChange={(event) => setFat(num(event.target.value, 0))}
              className="field"
            />
          </Field>
          <Field label="Углеводы, г" htmlFor="goal-carbs">
            <input
              id="goal-carbs"
              type="number"
              min={0}
              step={1}
              value={carbs}
              onChange={(event) => setCarbs(num(event.target.value, 0))}
              className="field"
            />
          </Field>
        </div>

        <div className="mt-4 rounded-xl bg-stone-50 p-4 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>
              Из БЖУ: <strong className="text-stone-800">{formatNumber(macroKcal, 0)} ккал</strong>
            </span>
            <span>
              Б {Math.round((protein * 4 * 100) / totalParts)}% · Ж{" "}
              {Math.round((fat * 9 * 100) / totalParts)}% · У{" "}
              {Math.round((carbs * 4 * 100) / totalParts)}%
            </span>
          </div>
          {mismatch ? (
            <p className="mt-2 text-amber-700">
              Сумма БЖУ даёт {formatNumber(macroKcal, 0)} ккал, а цель — {formatNumber(kcal, 0)} ккал.
              Разница {diff > 0 ? "+" : ""}
              {diff} ккал. Это не ошибка, но лучше сверить.
            </p>
          ) : (
            <p className="mt-2 text-emerald-700">БЖУ сходится с калорийностью.</p>
          )}
        </div>

        {state.error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="mt-4 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <Check className="h-4 w-4" />
            Норма сохранена
          </p>
        ) : null}

        <div className="mt-5">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Сохранить норму
          </Button>
        </div>
      </Card>
    </form>
  );
}
