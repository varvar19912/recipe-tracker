"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Flame, Loader2 } from "lucide-react";

import { DesktopSidebar, MobileHeader, MobileNav } from "@/components/app-nav";
import { ensureLocalData } from "@/lib/local/repo";
import { useProfileState } from "@/lib/local/use-local";

function Splash({ hint }: { hint?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
        <Flame className="h-7 w-7" />
      </span>
      <div>
        <p className="text-lg font-semibold text-stone-900">Кухня</p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-stone-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {hint ?? "Открываем локальную базу…"}
        </p>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const state = useProfileState();

  useEffect(() => {
    ensureLocalData().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (state && !state.profile) router.replace("/onboarding/");
  }, [state, router]);

  if (!state?.profile) return <Splash />;

  const name = state.profile.name;

  return (
    <div className="min-h-screen lg:flex">
      <DesktopSidebar userName={name} />
      <div className="min-w-0 flex-1">
        <MobileHeader userName={name} />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
