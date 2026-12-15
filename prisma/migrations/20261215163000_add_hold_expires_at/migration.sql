-- AlterTable
ALTER TABLE "UnitHold" ADD COLUMN "expiresAt" TIMESTAMP(3);

-- Backfill existing UnitHold rows with a 24-hour expiration from heldAt
UPDATE "UnitHold"
SET "expiresAt" = "heldAt" + INTERVAL '24 hours'
WHERE "expiresAt" IS NULL;

-- Enforce NOT NULL now that all rows are backfilled
ALTER TABLE "UnitHold" ALTER COLUMN "expiresAt" SET NOT NULL;

-- CreateIndex
CREATE INDEX "UnitHold_status_expiresAt_idx" ON "UnitHold"("status", "expiresAt");
