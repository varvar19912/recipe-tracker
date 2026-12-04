"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Apple,
  BookOpen,
  CalendarDays,
  Flame,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
} from "lucide-react";

import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Сегодня", icon: LayoutDashboard },
  { href: "/recipes", label: "Рецепты", icon: BookOpen },
  { href: "/diary", label: "Дневник", icon: CalendarDays },
  { href: "/products", label: "Продукты", icon: Apple },
  { href: "/settings", label: "Настройки", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopSidebar({ userName, userEmail }: { userName: string; userEmail: string }) {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-stone-200 bg-white/80 px-4 py-6 backdrop-blur lg:flex">
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2 text-lg font-semibold text-stone-900">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
          <Flame className="h-5 w-5" />
        </span>
        Кухня
      </Link>

      <Link
        href="/recipes/new"
        className="mt-7 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-700"
      >
        <Plus className="h-4 w-4" />
        Новый рецепт
      </Link>

      <nav className="mt-6 flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
              )}
            >
              <Icon className={cn("h-4.5 w-4.5", active ? "text-emerald-600" : "text-stone-400")} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-stone-200 pt-4">
        <div className="flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-900 text-sm font-semibold text-white">
            {userName.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-stone-800">{userName}</p>
            <p className="truncate text-xs text-stone-400">{userEmail}</p>
          </div>
        </div>
        <form action={logoutAction} className="mt-3">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
          >
            <LogOut className="h-4 w-4 text-stone-400" />
            Выйти
          </button>
        </form>
      </div>
    </aside>
  );
}

export function MobileHeader({ userName }: { userName: string }) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-[#f5f5f0]/90 px-4 py-3 backdrop-blur lg:hidden">
      <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-stone-900">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <Flame className="h-4 w-4" />
        </span>
        Кухня
      </Link>
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Выйти"
            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:bg-stone-200"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </form>
      </div>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
      <div className="grid grid-cols-5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition",
                active ? "text-emerald-700" : "text-stone-400",
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
