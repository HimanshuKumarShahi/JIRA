-- AlterTable: Project (add issueCounter)
ALTER TABLE "Project" ADD COLUMN "issueCounter" INTEGER NOT NULL DEFAULT 0;

-- AlterTable: Task (add issueNumber, backfill existing rows per project, then set NOT NULL)
ALTER TABLE "Task" ADD COLUMN "issueNumber" INTEGER;

WITH numbered AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (PARTITION BY "projectId" ORDER BY "createdAt" ASC, "id" ASC) AS rn
  FROM "Task"
)
UPDATE "Task" t
SET "issueNumber" = numbered.rn
FROM numbered
WHERE t."id" = numbered."id";

ALTER TABLE "Task" ALTER COLUMN "issueNumber" SET NOT NULL;

-- Backfill Project.issueCounter from existing tasks
UPDATE "Project" p
SET "issueCounter" = COALESCE(sub.max_issue, 0)
FROM (
  SELECT "projectId", MAX("issueNumber") AS max_issue
  FROM "Task"
  GROUP BY "projectId"
) sub
WHERE p."id" = sub."projectId";

-- Ensure every project owner is registered as ADMIN in ProjectMember
INSERT INTO "ProjectMember" ("id", "projectId", "userId", "role", "joinedAt")
SELECT
  'pm_owner_' || p."id",
  p."id",
  p."ownerId",
  'ADMIN'::"ProjectRole",
  CURRENT_TIMESTAMP
FROM "Project" p
ON CONFLICT ("projectId", "userId") DO NOTHING;

-- AlterTable: User (Better Auth compatibility, preserve avatarUrl as image and coalesce name)
ALTER TABLE "User" RENAME COLUMN "avatarUrl" TO "image";
ALTER TABLE "User" DROP COLUMN "password";
ALTER TABLE "User" ADD COLUMN "emailVerified" BOOLEAN NOT NULL DEFAULT false;
UPDATE "User" SET "name" = COALESCE("name", split_part("email", '@', 1), 'User') WHERE "name" IS NULL;
ALTER TABLE "User" ALTER COLUMN "name" SET NOT NULL;

-- CreateTable: Session
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Account
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable: Verification
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Account_userId_idx" ON "Account"("userId");

-- CreateIndex
CREATE INDEX "Verification_identifier_idx" ON "Verification"("identifier");

-- CreateIndex
CREATE INDEX "Comment_taskId_createdAt_idx" ON "Comment"("taskId", "createdAt");

-- CreateIndex
CREATE INDEX "ProjectMember_userId_idx" ON "ProjectMember"("userId");

-- CreateIndex
CREATE INDEX "Task_projectId_status_position_idx" ON "Task"("projectId", "status", "position");

-- CreateIndex
CREATE INDEX "Task_assigneeId_idx" ON "Task"("assigneeId");

-- CreateIndex
CREATE UNIQUE INDEX "Task_projectId_issueNumber_key" ON "Task"("projectId", "issueNumber");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
