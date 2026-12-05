"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, Target, Trash2 } from "lucide-react";

import { Button, Card, Field } from "@/components/ui";
import { formatDateHuman, toISODate } from "@/lib/date";
import { deleteWeight, saveWeight, updateGoalWeight } from "@/lib/local/repo";
import type { WeightEntry } from "@/lib/local/types";
import { formatNumber, num } from "@/lib/utils";

function WeightChart({ entries, goal }: { entries: WeightEntry[]; goal: number | null }) {
  const recent = entries.slice(-30);
  if (recent.length === 0) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl bg-white/50 text-xs text-stone-500">
        Добавьте первый вес — здесь появится график.
      </div>
    );
  }

  const width = 320;
  const height = 132;
  const padX = 10;
  const padY = 14;
  const values = recent.map((entry) => entry.kg);
  const domain = goal ? [...values, goal] : values;
  const min = Math.min(...domain);
  const max = Math.max(...domain);
  const span = Math.max(max - min, 1);
  const low = min - span * 0.15;
  const high = max + span * 0.15;
  const x = (index: number) =>
    recent.length === 1 ? width / 2 : padX + (index / (recent.length - 1)) * (width - padX * 2);
  const y = (value: number) => padY + ((high - value) / (high - low)) * (height - padY * 2);
  const points = recent.map((entry, index) => `${x(index)},${y(entry.kg)}`).join(" ");
  const goalY = goal ? y(goal) : null;

  return (
    <div className="rounded-xl bg-white/50 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full" role="img" aria-label="График веса">
        {[0.25, 0.5, 0.75].map((part) => (
          <line
            key={part}
            x1={padX}
            x2={width - padX}
            y1={padY + part * (height - padY * 2)}
            y2={padY + part * (height - padY * 2)}
            stroke="currentColor"
            className="text-stone-300/50"
            strokeDasharray="3 4"
          />
        ))}
        {goalY !== null ? (
          <>
            <line
              x1={padX}
              x2={width - padX}
              y1={goalY}
              y2={goalY}
              stroke="#a94e86"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text x={width - padX} y={goalY - 4} textAnchor="end" fontSize="9" fill="#943f74">
              цель {formatNumber(goal ?? 0, 1)}
            </text>
          </>
        ) : null}
        {recent.length > 1 ? (
          <polyline
            points={points}
            fill="none"
            stroke="#8d6cab"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {recent.map((entry, index) => (
          <circle key={entry.id} cx={x(index)} cy={y(entry.kg)} r="3.2" fill="#8d6cab" />
        ))}
      </svg>
      <div className="flex justify-between px-1 text-[10px] text-stone-500">
        <span>{formatDateHuman(recent[0].date)}</span>
        <span>{formatDateHuman(recent[recent.length - 1].date)}</span>
      </div>
    </div>
  );
}

export function WeightPanel({
  entries,
  goalWeight,
}: {
  entries: WeightEntry[];
  goalWeight: number | null;
}) {
  const [date, setDate] = useState(toISODate());
  const [kg, setKg] = useState("");
  const [note, setNote] = useState("");
  const [goal, setGoal] = useState(goalWeight ? String(goalWeight) : "");
  const [pending, startTransition] = useTransition();
  const [goalPending, startGoalTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const latest = entries[entries.length - 1];
  const monthAgo = entries.filter(
    (entry) => Date.now() - new Date(`${entry.date}T00:00:00`).getTime() <= 30 * 86_400_000,
  )[0];
  const change = latest && monthAgo && monthAgo.id !== latest.id ? latest.kg - monthAgo.kg : 0;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await saveWeight({ date, kg: num(kg), note });
      if (result.error) {
        setError(result.error);
        return;
      }
      setKg("");
      setNote("");
      setMessage("Вес сохранён");
    });
  }

  function saveGoal(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    startGoalTransition(async () => {
      const result = await updateGoalWeight(goal.trim() ? num(goal) : null);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Цель по весу сохранена");
    });
  }

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">Вес</h2>
          <p className="mt-0.5 text-xs text-stone-500">Динамика за последние 30 измерений.</p>
        </div>
        {latest ? (
          <div className="text-right">
            <p className="text-2xl font-semibold tabular-nums text-stone-900">
              {formatNumber(latest.kg, 1)}
              <span className="ml-1 text-xs font-normal text-stone-500">кг</span>
            </p>
            {change !== 0 ? (
              <p
                className={`text-[11px] font-medium tabular-nums ${
                  change > 0 ? "text-carbs-ink" : "text-emerald-700"
                }`}
              >
                {change > 0 ? "+" : ""}
                {formatNumber(change, 1)} кг за 30 дней
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4">
        <WeightChart entries={entries} goal={goalWeight} />
      </div>

      <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Дата" htmlFor="weight-date">
          <input
            id="weight-date"
            type="date"
            value={date}
            max={toISODate()}
            onChange={(event) => setDate(event.target.value)}
            className="field"
            required
          />
        </Field>
        <Field label="Вес, кг" htmlFor="weight-kg">
          <input
            id="weight-kg"
            type="number"
            min={20}
            max={500}
            step={0.1}
            value={kg}
            onChange={(event) => setKg(event.target.value)}
            placeholder={latest ? formatNumber(latest.kg, 1) : "72,5"}
            className="field"
            required
          />
        </Field>
        <Field label="Заметка" htmlFor="weight-note" className="sm:col-span-2">
          <input
            id="weight-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Например: утром, натощак"
            className="field"
          />
        </Field>
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Сохранить вес
          </Button>
        </div>
      </form>

      <form onSubmit={saveGoal} className="mt-4 flex flex-wrap items-end gap-2 border-t border-stone-100 pt-4">
        <Field label="Цель по весу, кг" htmlFor="goal-weight" className="min-w-40 flex-1">
          <input
            id="goal-weight"
            type="number"
            min={20}
            max={500}
            step={0.1}
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder="Не задана"
            className="field"
          />
        </Field>
        <Button type="submit" variant="outline" disabled={goalPending}>
          {goalPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
          Сохранить цель
        </Button>
      </form>

      {message ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          {message}
        </p>
      ) : null}
      {error ? <p className="mt-3 text-xs text-red-700">{error}</p> : null}

      {entries.length > 0 ? (
        <div className="mt-4 border-t border-stone-100 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">История</h3>
          <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
            {[...entries].reverse().slice(0, 20).map((entry) => (
              <li key={entry.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/40">
                <span className="w-24 shrink-0 text-xs text-stone-500">{formatDateHuman(entry.date)}</span>
                <span className="font-medium tabular-nums text-stone-800">{formatNumber(entry.kg, 1)} кг</span>
                {entry.note ? <span className="min-w-0 flex-1 truncate text-[11px] text-stone-500">{entry.note}</span> : null}
                <button
                  type="button"
                  aria-label="Удалить запись веса"
                  onClick={() => startTransition(async () => { await deleteWeight(entry.id); })}
                  className="ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition hover:bg-red-100 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
