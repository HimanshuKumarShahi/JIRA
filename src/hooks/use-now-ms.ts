"use client";

import { useSyncExternalStore } from "react";

let currentNow = 0;
const listeners = new Set<() => void>();
let intervalId: number | null = null;

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (typeof window !== "undefined" && intervalId === null) {
    currentNow = Date.now();
    intervalId = window.setInterval(() => {
      currentNow = Date.now();
      for (const listener of listeners) {
        listener();
      }
    }, 30_000);
  }
  return () => {
    listeners.delete(callback);
    if (listeners.size === 0 && intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };
}

function getSnapshot(): number | null {
  if (typeof window === "undefined") return null;
  if (currentNow === 0) currentNow = Date.now();
  return currentNow;
}

export function useNowMs(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
