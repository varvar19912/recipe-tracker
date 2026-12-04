"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2, UserPlus } from "lucide-react";

import { registerAction, type AuthState } from "@/app/actions/auth";
import { Button, Field } from "@/components/ui";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(registerAction, {});

  return (
    <div>
      <div className="mb-8">
        <div className="mb-6 flex items-center gap-2.5 text-lg font-semibold text-stone-900 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <UserPlus className="h-5 w-5" />
          </span>
          Кухня
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Создать аккаунт</h1>
        <p className="mt-1 text-sm text-stone-500">
          Свои рецепты, продукты и дневник — отдельно для каждого пользователя.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <Field label="Имя" htmlFor="name" hint="Необязательно">
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Как вас зовут"
            className="field"
          />
        </Field>

        <Field label="Email" htmlFor="email">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            className="field"
          />
        </Field>

        <Field label="Пароль" htmlFor="password" hint="Минимум 8 символов">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            placeholder="••••••••"
            className="field"
          />
        </Field>

        {state.error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {pending ? "Создаём…" : "Зарегистрироваться"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-500">
        Уже есть аккаунт?{" "}
        <Link href="/login" className="font-medium text-emerald-700 hover:underline">
          Войти
        </Link>
      </p>
    </div>
  );
}
