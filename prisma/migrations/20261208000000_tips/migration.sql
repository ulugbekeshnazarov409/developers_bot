-- CreateTable
CREATE TABLE "Tip" (
    "id" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "postId" TEXT,
    "stars" INTEGER NOT NULL,
    "chargeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tip_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tip_chargeId_key" ON "Tip"("chargeId");

-- CreateIndex
CREATE INDEX "Tip_toId_createdAt_idx" ON "Tip"("toId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Tip_postId_idx" ON "Tip"("postId");

-- AddForeignKey
ALTER TABLE "Tip" ADD CONSTRAINT "Tip_fromId_fkey" FOREIGN KEY ("fromId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tip" ADD CONSTRAINT "Tip_toId_fkey" FOREIGN KEY ("toId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tip" ADD CONSTRAINT "Tip_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE SET NULL ON UPDATE CASCADE;

