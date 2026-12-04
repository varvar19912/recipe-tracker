import type { Metadata } from "next";
import { UserRound } from "lucide-react";

import { SettingsForm } from "./settings-form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Настройки" };

export default async function SettingsPage() {
  const user = await requireUser();
  const goal = user.goal ?? { kcal: 2000, protein: 120, fat: 65, carbs: 240 };

  return (
    <div className="space-y-6">
      <PageHeader title="Настройки" description="Норма КБЖУ и данные аккаунта." />

      <SettingsForm
        initial={{ kcal: goal.kcal, protein: goal.protein, fat: goal.fat, carbs: goal.carbs }}
      />

      <Card className="p-5">
        <h2 className="flex items-center gap-2 text-base font-semibold text-stone-900">
          <UserRound className="h-4 w-4 text-stone-400" />
          Аккаунт
        </h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <dt className="text-stone-500">Имя</dt>
            <dd className="font-medium text-stone-800">{user.name || "Не указано"}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <dt className="text-stone-500">Email</dt>
            <dd className="font-medium text-stone-800">{user.email}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-stone-500">Аккаунт создан</dt>
            <dd className="font-medium text-stone-800">
              {user.createdAt.toLocaleDateString("ru-RU")}
            </dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="green">Локальная база SQLite</Badge>
          <Badge tone="neutral">Данные хранятся на этом компьютере</Badge>
        </div>
      </Card>
    </div>
  );
}
