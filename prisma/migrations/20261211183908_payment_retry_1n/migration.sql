-- DropIndex
DROP INDEX "payment_enrollmentId_key";

-- CreateIndex
CREATE INDEX "payment_enrollmentId_idx" ON "payment"("enrollmentId");
