"use client";

import { useEffect } from "react";

import { requestPersistentStorage } from "@/lib/local/repo";

/**
 * Регистрирует service worker и просит браузер не вычищать данные.
 * В dev-режиме не вмешиваемся, чтобы не кэшировать горячую перезагрузку.
 */
export function PwaSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") return;

    requestPersistentStorage().catch(() => undefined);

    if (!("serviceWorker" in navigator)) return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/$/, "") || "";

    navigator.serviceWorker
      .register(`${base}/sw.js`, { scope: `${base}/` })
      .catch(() => undefined);
  }, []);

  return null;
}
