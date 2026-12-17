-- Kotak pesan notifikasi di header: jenis baru (LOGIN, STOCK_CHANGE), penanda sudah dibaca, dan pengaturan per pengguna.

-- AlterTable
ALTER TABLE `Notification`
    MODIFY `type` ENUM('NEW_ORDER', 'ORDER_CANCELLED_STOCK_RESTORED', 'LOW_STOCK', 'SYNC_FAILED', 'LOGIN', 'STOCK_CHANGE') NOT NULL,
    ADD COLUMN `readAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `NotificationSettings`
    ADD COLUMN `loginAlert` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `stockChange` BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX `Notification_userId_readAt_idx` ON `Notification`(`userId`, `readAt`);
