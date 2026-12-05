"use client";

import { useLiveQuery } from "dexie-react-hooks";

import { getDb } from "./db";
import type { Profile } from "./types";

export type ProfileState = { profile: Profile | null } | undefined;

/** undefined — база ещё открывается, null — профиля нет (нужен онбординг). */
export function useProfileState(): ProfileState {
  return useLiveQuery(async () => {
    if (typeof window === "undefined") return undefined;
    const profile = await getDb().profile.get("me");
    return { profile: profile ?? null };
  }, []);
}
