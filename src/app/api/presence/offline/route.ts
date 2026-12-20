import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOptionalSession } from "@/lib/permissions";
import {
  getTodayDateKey,
  MAX_HEARTBEAT_DELTA_SEC,
} from "@/lib/presence";

export async function POST() {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json({ ok: true });
  }

  const now = new Date();
  const todayKey = getTodayDateKey(now);

  const current = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      isOnline: true,
      lastSeenAt: true,
      workDayDate: true,
      workedSecondsToday: true,
      totalWorkedSeconds: true,
    },
  });

  if (!current) {
    return NextResponse.json({ ok: true });
  }

  const baseToday =
    current.workDayDate === todayKey ? current.workedSecondsToday : 0;

  let deltaSec = 0;
  if (current.isOnline && current.lastSeenAt) {
    const diffSec = Math.floor(
      (now.getTime() - current.lastSeenAt.getTime()) / 1000
    );
    if (diffSec > 0 && diffSec <= MAX_HEARTBEAT_DELTA_SEC) {
      deltaSec = diffSec;
    }
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      isOnline: false,
      lastSeenAt: now,
      workDayDate: todayKey,
      workedSecondsToday: baseToday + deltaSec,
      totalWorkedSeconds: current.totalWorkedSeconds + deltaSec,
    },
  });

  return NextResponse.json({ ok: true });
}
