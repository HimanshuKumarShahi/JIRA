"use client";

import * as React from "react";

const HEARTBEAT_INTERVAL_MS = 45 * 1000;

export function PresenceTracker() {
  React.useEffect(() => {
    const pingOnline = () => {
      if (document.visibilityState !== "visible") return;
      void fetch("/api/presence/heartbeat", {
        method: "POST",
        keepalive: true,
      }).catch(() => {});
    };

    const pingOffline = () => {
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/presence/offline");
      } else {
        void fetch("/api/presence/offline", {
          method: "POST",
          keepalive: true,
        }).catch(() => {});
      }
    };

    pingOnline();

    const interval = window.setInterval(pingOnline, HEARTBEAT_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        pingOnline();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", pingOffline);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", pingOffline);
    };
  }, []);

  return null;
}
