"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

let cachedStartOfToday: number | null = null;
function getStartOfTodaySnapshot(): number {
  if (cachedStartOfToday === null) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    cachedStartOfToday = d.getTime();
  }
  return cachedStartOfToday;
}

export function useTodayMs(): number | null {
  return useSyncExternalStore(
    emptySubscribe,
    getStartOfTodaySnapshot,
    () => null
  );
}
