-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED');

-- AlterTable
ALTER TABLE "FamilyInvitation" ADD COLUMN     "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING';
