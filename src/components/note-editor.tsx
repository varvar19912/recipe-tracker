"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, MessageSquare } from "lucide-react";

import { Card } from "@/components/ui";
import { saveDayNote, saveMealNote } from "@/lib/local/repo";
import type { MealType } from "@/lib/types";
import { cn } from "@/lib/utils";

type SaveState = "idle" | "saving" | "saved";

function useNoteSave(
  save: (text: string) => Promise<unknown>,
  initial: string,
) {
  const [text, setText] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(initial);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function change(value: string) {
    setText(value);
    latest.current = value;
    setState("idle");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setState("saving");
      await save(latest.current);
      setState("saved");
    }, 600);
  }

  async function flush() {
    if (timer.current) clearTimeout(timer.current);
    if (latest.current === initial && state !== "idle") return;
    setState("saving");
    await save(latest.current);
    setState("saved");
  }

  return { text, state, change, flush };
}

function SaveStatus({ state }: { state: SaveState }) {
  if (state === "idle") return null;
  return (
    <span className="flex items-center gap-1 text-[11px] text-stone-400">
      {state === "saving" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Check className="h-3 w-3 text-emerald-700" />
      )}
      {state === "saving" ? "Сохраняем…" : "Сохранено"}
    </span>
  );
}

export function DayNoteCard({ date, initial }: { date: string; initial: string }) {
  const note = useNoteSave((text) => saveDayNote(date, text), initial);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">Заметка дня</h2>
          <p className="mt-0.5 text-xs text-stone-500">
            Как прошёл день, самочувствие, что хочется изменить.
          </p>
        </div>
        <SaveStatus state={note.state} />
      </div>
      <textarea
        value={note.text}
        onChange={(event) => note.change(event.target.value)}
        onBlur={note.flush}
        rows={3}
        maxLength={2000}
        placeholder="Например: после обеда было тяжело, вечером хотелось сладкого…"
        className="field mt-3 resize-y"
      />
    </Card>
  );
}

export function MealNote({
  date,
  meal,
  initial,
}: {
  date: string;
  meal: MealType;
  initial: string;
}) {
  const note = useNoteSave((text) => saveMealNote(date, meal, text), initial);
  const [open, setOpen] = useState(false);
  const hasText = note.text.trim().length > 0;

  if (!open) {
    return (
      <div className="flex items-center gap-2">
        {hasText ? (
          <p className="min-w-0 flex-1 truncate text-xs text-stone-500" title={note.text}>
            {note.text}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-stone-500 transition hover:bg-white/60 hover:text-stone-800",
            !hasText && "text-stone-400",
          )}
        >
          <MessageSquare className="h-3.5 w-3.5" />
          {hasText ? "Изменить" : "Заметка"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <textarea
        autoFocus
        value={note.text}
        onChange={(event) => note.change(event.target.value)}
        onBlur={note.flush}
        rows={2}
        maxLength={2000}
        placeholder="Комментарий к этому приёму пищи"
        className="field resize-y text-sm"
      />
      <div className="flex items-center justify-between gap-2">
        <SaveStatus state={note.state} />
        <button
          type="button"
          onClick={() => {
            void note.flush();
            setOpen(false);
          }}
          className="rounded-lg px-2 py-1 text-[11px] font-medium text-stone-500 transition hover:bg-white/60 hover:text-stone-800"
        >
          Готово
        </button>
      </div>
    </div>
  );
}
