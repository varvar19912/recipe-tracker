import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { shiftISODate, startOfWeek, weekdayShort } from "@/lib/date";
import { cn, formatNumber } from "@/lib/utils";

export function DiaryWeekStrip({
  date,
  today,
  marks,
}: {
  date: string;
  today: string;
  /** Калории по дням недели: дата → ккал. */
  marks: Record<string, number>;
}) {
  const weekStart = startOfWeek(date);
  const days = Array.from({ length: 7 }, (_, index) => shiftISODate(weekStart, index));

  return (
    <div className="rounded-2xl border border-stone-200 bg-ui p-2 shadow-[0_1px_3px_rgba(61,53,58,0.06)]">
      <div className="flex items-center gap-1">
        <Link
          href={`/diary/?date=${shiftISODate(date, -7)}`}
          aria-label="Предыдущая неделя"
          className="flex h-10 w-7 shrink-0 items-center justify-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>

        <div className="grid flex-1 grid-cols-7 gap-1">
          {days.map((day) => {
            const selected = day === date;
            const isToday = day === today;
            const kcal = marks[day] ?? 0;
            return (
              <Link
                key={day}
                href={`/diary/?date=${day}`}
                aria-current={selected ? "date" : undefined}
                title={
                  kcal > 0
                    ? `${formatNumber(kcal, 0)} ккал`
                    : isToday
                      ? "Сегодня"
                      : undefined
                }
                className={cn(
                  "flex min-w-0 flex-col items-center gap-0.5 rounded-xl py-2 transition",
                  selected
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isToday
                      ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200"
                      : "text-stone-600 hover:bg-stone-100",
                )}
              >
                <span
                  className={cn(
                    "text-[9px] font-medium capitalize leading-none",
                    selected ? "text-white/75" : "text-stone-400",
                  )}
                >
                  {weekdayShort(day)}
                </span>
                <span className="text-sm font-semibold leading-none tabular-nums">
                  {Number(day.slice(8, 10))}
                </span>
                <span
                  className={cn(
                    "mt-0.5 h-1 w-1 rounded-full",
                    kcal > 0
                      ? selected
                        ? "bg-white/80"
                        : "bg-emerald-500"
                      : "bg-transparent",
                  )}
                />
              </Link>
            );
          })}
        </div>

        <Link
          href={`/diary/?date=${shiftISODate(date, 7)}`}
          aria-label="Следующая неделя"
          className="flex h-10 w-7 shrink-0 items-center justify-center rounded-lg text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
