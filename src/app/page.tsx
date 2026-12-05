"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useProfileState } from "@/lib/local/use-local";

export default function HomePage() {
  const router = useRouter();
  const state = useProfileState();

  useEffect(() => {
    if (!state) return;
    router.replace(state.profile ? "/dashboard/" : "/onboarding/");
  }, [state, router]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-stone-400">
      Загружаем…
    </div>
  );
}
