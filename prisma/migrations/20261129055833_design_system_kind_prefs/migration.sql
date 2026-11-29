-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "description" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'meetup';

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "kind" TEXT NOT NULL DEFAULT 'discussion';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "preferences" JSONB;

-- CreateIndex
CREATE INDEX "Post_kind_createdAt_idx" ON "Post"("kind", "createdAt" DESC);
UPDATE "Post" SET "kind" = 'question' WHERE "channelId" = 'qa';
