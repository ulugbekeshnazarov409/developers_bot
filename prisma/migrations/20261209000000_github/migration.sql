-- AlterTable
ALTER TABLE "User" ADD COLUMN     "githubData" JSONB,
ADD COLUMN     "githubLogin" TEXT,
ADD COLUMN     "githubSyncedAt" TIMESTAMP(3),
ADD COLUMN     "githubVerified" BOOLEAN NOT NULL DEFAULT false;

