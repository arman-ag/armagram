-- AlterTable
ALTER TABLE "AIConversation" ADD COLUMN "clientKey" TEXT;

-- CreateIndex
CREATE INDEX "AIConversation_userId_clientKey_idx" ON "AIConversation"("userId", "clientKey");
