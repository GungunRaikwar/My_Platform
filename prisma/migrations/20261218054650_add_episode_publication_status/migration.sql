-- AlterTable
ALTER TABLE "Episode" ADD COLUMN     "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT';

-- CreateIndex
CREATE INDEX "Episode_status_idx" ON "Episode"("status");
