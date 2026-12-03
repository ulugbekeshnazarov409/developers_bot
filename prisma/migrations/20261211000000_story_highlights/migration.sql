-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "highlight" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "linkLabel" TEXT,
ADD COLUMN     "linkUrl" TEXT;

-- CreateIndex
CREATE INDEX "Story_authorId_highlight_idx" ON "Story"("authorId", "highlight");

