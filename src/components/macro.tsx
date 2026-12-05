import { cn, formatNumber } from "@/lib/utils";
import type { Macros } from "@/lib/macros";

type Tone = "kcal" | "protein" | "fat" | "carbs";

const TONES: Record<Tone, { ring: string; text: string; bar: string; soft: string }> = {
  kcal: {
    ring: "stroke-kcal",
    text: "text-kcal-ink",
    bar: "bg-kcal",
    soft: "bg-kcal-soft",
  },
  protein: {
    ring: "stroke-protein",
    text: "text-protein-ink",
    bar: "bg-protein",
    soft: "bg-protein-soft",
  },
  fat: {
    ring: "stroke-fat",
    text: "text-fat-ink",
    bar: "bg-fat",
    soft: "bg-fat-soft",
  },
  carbs: {
    ring: "stroke-carbs",
    text: "text-carbs-ink",
    bar: "bg-carbs",
    soft: "bg-carbs-soft",
  },
};

export function MacroRing({
  tone,
  value,
  target,
  label,
  unit = "г",
  size = 92,
}: {
  tone: Tone;
  value: number;
  target: number;
  label: string;
  unit?: string;
  size?: number;
}) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? Math.min(value / target, 1) : 0;
  const over = target > 0 && value > target * 1.02;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 92 92" className="h-full w-full -rotate-90">
          <circle cx="46" cy="46" r={radius} fill="none" strokeWidth="8" className="stroke-stone-100" />
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - ratio)}
            className={cn(TONES[tone].ring, "transition-all")}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn("text-sm font-semibold leading-none", over ? "text-red-600" : TONES[tone].text)}>
            {formatNumber(value, unit === "ккал" ? 0 : 1)}
          </span>
          <span className="mt-0.5 text-[9px] uppercase tracking-wide text-stone-400">{unit}</span>
        </div>
      </div>
      <div className="text-center">
        <p className={cn("text-xs font-semibold", TONES[tone].text)}>{label}</p>
        <p className="text-[11px] text-stone-400">из {formatNumber(target, 0)}</p>
      </div>
    </div>
  );
}

export function MacroBar({
  tone,
  label,
  value,
  target,
  unit = "г",
}: {
  tone: Tone;
  label: string;
  value: number;
  target?: number;
  unit?: string;
}) {
  const hasTarget = typeof target === "number" && target > 0;
  const ratio = hasTarget ? Math.min((value / target) * 100, 100) : 0;
  const over = hasTarget && value > target * 1.02;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-xs">
        <span className="flex items-center gap-1.5 font-medium text-stone-600">
          <span className={cn("h-2 w-2 rounded-full", TONES[tone].bar)} />
          {label}
        </span>
        <span className={cn("tabular-nums", over ? "font-semibold text-red-600" : "text-stone-500")}>
          {hasTarget
            ? `${formatNumber(value, 1)} / ${formatNumber(target, 0)} ${unit}`
            : `${formatNumber(value, 1)} ${unit}`}
        </span>
      </div>
      {hasTarget ? (
        <div className="h-2 overflow-hidden rounded-full bg-stone-100">
          <div
            className={cn("h-full rounded-full transition-all", over ? "bg-red-500" : TONES[tone].bar)}
            style={{ width: `${ratio}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

export function MacroPills({ macros, className }: { macros: Macros; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5 text-[11px]", className)}>
      <span className="rounded-full bg-protein px-2 py-0.5 font-semibold text-stone-950">
        Б {formatNumber(macros.protein, 1)}
      </span>
      <span className="rounded-full bg-fat px-2 py-0.5 font-semibold text-stone-950">
        Ж {formatNumber(macros.fat, 1)}
      </span>
      <span className="rounded-full bg-carbs px-2 py-0.5 font-semibold text-stone-950">
        У {formatNumber(macros.carbs, 1)}
      </span>
    </div>
  );
}
