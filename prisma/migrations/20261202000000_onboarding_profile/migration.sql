-- AlterTable
ALTER TABLE "User" ADD COLUMN     "directions" TEXT[],
ADD COLUMN     "headline" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "onboardingStep" INTEGER NOT NULL DEFAULT 0;
