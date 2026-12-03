-- AlterTable
ALTER TABLE "User" ADD COLUMN     "botBlocked" BOOLEAN NOT NULL DEFAULT false;


-- Repair: a Telegram 403 used to switch `notifyBot` off permanently, silently muting members who simply
-- hadn't opened the bot yet. Turn their notifications back on, parked as "blocked" until they reach the
-- bot again (/start, any message, or granting write access in the Mini App).
UPDATE "User" SET "notifyBot" = true, "botBlocked" = true WHERE "notifyBot" = false;
