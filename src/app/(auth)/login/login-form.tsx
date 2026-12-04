"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";

import { loginAction, type AuthState } from "@/app/actions/auth";
import { Button, Field } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(loginAction, {});

  return (
    <div>
      <div className="mb-8">
        <div className="mb-6 flex items-center gap-2.5 text-lg font-semibold text-stone-900 lg:hidden">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <LogIn className="h-5 w-5" />
          </span>
          Кухня
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">С возвращением</h1>
        <p className="mt-1 text-sm text-stone-500">Войдите, чтобы продолжить вести дневник.</p>
      </div>

      <form action={formAction} className="space-y-4">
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

        <Field label="Пароль" htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            className="field"
          />
        </Field>

        {state.error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {pending ? "Входим…" : "Войти"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-500">
        Нет аккаунта?{" "}
        <Link href="/register" className="font-medium text-emerald-700 hover:underline">
          Зарегистрироваться
        </Link>
      </p>

      <p className="mt-8 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 text-center text-xs text-stone-500">
        Демо-доступ: <span className="font-medium text-stone-700">demo@recipe.local</span> /{" "}
        <span className="font-medium text-stone-700">demo1234</span>
      </p>
    </div>
  );
}
