/*
  Warnings:

  - You are about to drop the column `isPublic` on the `Community` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Community" DROP COLUMN "isPublic";

-- AlterTable
ALTER TABLE "Game" ALTER COLUMN "visibility" SET DEFAULT 'COMMUNITY_ONLY';

-- CreateIndex
CREATE INDEX "Game_organizerId_idx" ON "Game"("organizerId");

-- CreateIndex
CREATE INDEX "Venue_createdById_idx" ON "Venue"("createdById");
