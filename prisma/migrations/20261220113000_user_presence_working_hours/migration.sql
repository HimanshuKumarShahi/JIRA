-- AlterTable: User (add online/offline presence & daily/total working seconds)
ALTER TABLE "User"
  ADD COLUMN "isOnline" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "lastSeenAt" TIMESTAMP(3),
  ADD COLUMN "workDayDate" TEXT,
  ADD COLUMN "workedSecondsToday" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "totalWorkedSeconds" INTEGER NOT NULL DEFAULT 0;
