-- AlterEnum
ALTER TYPE "PaymentMethod" ADD VALUE 'MIDTRANS_QRIS';

-- AlterEnum
ALTER TYPE "PaymentStatus" ADD VALUE 'EXPIRED';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "provider" TEXT,
ADD COLUMN     "providerOrderId" TEXT,
ADD COLUMN     "providerStatus" TEXT,
ADD COLUMN     "providerTransactionId" TEXT,
ADD COLUMN     "qrCodeUrl" TEXT,
ADD COLUMN     "qrString" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerOrderId_key" ON "Payment"("providerOrderId");
