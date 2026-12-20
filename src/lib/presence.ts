export const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;
export const MAX_HEARTBEAT_DELTA_SEC = 180;

export function getTodayDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isUserOnline(
  isOnline: boolean,
  lastSeenAt: string | Date | null | undefined,
  nowMs: number | null
): boolean {
  if (!isOnline || !lastSeenAt || nowMs === null) return false;
  const ts =
    typeof lastSeenAt === "string"
      ? new Date(lastSeenAt).getTime()
      : lastSeenAt.getTime();
  return nowMs - ts <= ONLINE_THRESHOLD_MS;
}

export function formatWorkedDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0m";
  if (totalSeconds < 60) return "<1m";
  const totalMinutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}
