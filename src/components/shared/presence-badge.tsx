"use client";

import { formatDistanceToNow } from "date-fns";
import { Clock } from "lucide-react";
import { formatWorkedDuration, isUserOnline } from "@/lib/presence";
import type { UserPresenceSnapshot } from "@/lib/types";
import { useNowMs } from "@/hooks/use-now-ms";
import { cn } from "@/lib/utils";

export function PresenceStatusPill({
  presence,
  showLastSeen = true,
  className,
}: {
  presence: UserPresenceSnapshot;
  showLastSeen?: boolean;
  className?: string;
}) {
  const nowMs = useNowMs();
  const online = isUserOnline(presence.isOnline, presence.lastSeenAt, nowMs);

  const lastSeenLabel =
    presence.lastSeenAt && nowMs !== null
      ? formatDistanceToNow(new Date(presence.lastSeenAt), { addSuffix: true })
      : "Never";

  return (
    <div className={cn("flex flex-col gap-0.5", className)}>
      <span
        className={cn(
          "inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
          online
            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            : "border-border bg-muted/60 text-muted-foreground"
        )}
      >
        <span className="relative flex size-1.5">
          {online && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          )}
          <span
            className={cn(
              "relative inline-flex size-1.5 rounded-full",
              online ? "bg-emerald-500" : "bg-slate-400"
            )}
          />
        </span>
        {online ? "Online" : "Offline"}
      </span>
      {showLastSeen && !online && (
        <span className="text-[10px] text-muted-foreground">
          Last seen {lastSeenLabel}
        </span>
      )}
    </div>
  );
}

export function WorkingHoursPill({
  presence,
  compact = false,
}: {
  presence: UserPresenceSnapshot;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <Clock className="size-3.5 shrink-0 text-primary/80" />
      <span className="font-mono font-medium tabular-nums text-foreground">
        {formatWorkedDuration(presence.workedSecondsToday)}
      </span>
      {!compact && (
        <span className="text-[11px] text-muted-foreground">
          today · {formatWorkedDuration(presence.totalWorkedSeconds)} total
        </span>
      )}
    </div>
  );
}
