-- Add expiration and single-use tracking to password reset tokens.
ALTER TABLE "ResetToken"
  ADD COLUMN "expiresAt" TIMESTAMP(3),
  ADD COLUMN "usedAt" TIMESTAMP(3);

-- Existing reset tokens are given a short validity window during deployment.
UPDATE "ResetToken"
SET "expiresAt" = "createdAt" + INTERVAL '30 minutes'
WHERE "expiresAt" IS NULL;

ALTER TABLE "ResetToken"
  ALTER COLUMN "expiresAt" SET NOT NULL;

CREATE INDEX "ResetToken_expiresAt_idx" ON "ResetToken"("expiresAt");
