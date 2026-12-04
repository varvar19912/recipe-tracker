import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Flame, HeartPulse, Sparkles } from "lucide-react";

import { getSession } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-emerald-950 px-12 py-14 text-emerald-50 lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(120% 80% at 10% 0%, #065f46 0%, transparent 55%), radial-gradient(90% 70% at 100% 100%, #0f766e 0%, transparent 60%)",
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2.5 text-lg font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-200">
              <Flame className="h-5 w-5" />
            </span>
            Кухня
          </div>
          <h1 className="mt-16 max-w-md text-4xl font-semibold leading-tight tracking-tight">
            Рецепты, КБЖУ и дневник — в одном месте.
          </h1>
          <p className="mt-4 max-w-sm text-emerald-100/70">
            Считайте калории по ингредиентам, храните видео и в конце дня получайте
            подсказку, чем добрать остаток нормы.
          </p>
        </div>

        <div className="relative space-y-5 text-sm text-emerald-100/80">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 text-emerald-300" />
            <p>Автоматический расчёт на порцию и на 100 г</p>
          </div>
          <div className="flex items-start gap-3">
            <HeartPulse className="mt-0.5 h-4 w-4 text-emerald-300" />
            <p>Дневник питания и контроль дневной нормы</p>
          </div>
          <div className="flex items-start gap-3">
            <Flame className="mt-0.5 h-4 w-4 text-emerald-300" />
            <p>Подбор блюд под оставшиеся калории и БЖУ</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm animate-rise">{children}</div>
      </div>
    </div>
  );
}
