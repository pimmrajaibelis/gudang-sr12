CREATE TABLE `SaleReturn` (
    `id` VARCHAR(191) NOT NULL,
    `returnNo` VARCHAR(40) NOT NULL,
    `clientRef` VARCHAR(64) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `reason` VARCHAR(255) NOT NULL,
    `refund` DOUBLE NOT NULL,
    `refundMethod` VARCHAR(16) NOT NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `createdByName` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    UNIQUE INDEX `SaleReturn_returnNo_key`(`returnNo`),
    UNIQUE INDEX `SaleReturn_clientRef_key`(`clientRef`),
    INDEX `SaleReturn_saleId_idx`(`saleId`),
    INDEX `SaleReturn_createdAt_idx`(`createdAt`),
    INDEX `SaleReturn_createdById_createdAt_idx`(`createdById`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SaleReturnItem` (
    `id` VARCHAR(191) NOT NULL,
    `returnId` VARCHAR(191) NOT NULL,
    `saleItemId` VARCHAR(191) NULL,
    `productId` VARCHAR(191) NULL,
    `sku` VARCHAR(100) NOT NULL,
    `name` VARCHAR(300) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `price` DOUBLE NOT NULL,
    `condition` VARCHAR(16) NOT NULL,
    `restocked` BOOLEAN NOT NULL DEFAULT false,
    INDEX `SaleReturnItem_returnId_idx`(`returnId`),
    INDEX `SaleReturnItem_saleItemId_idx`(`saleItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CashShift` (
    `id` VARCHAR(191) NOT NULL,
    `cashierId` VARCHAR(191) NOT NULL,
    `cashierName` VARCHAR(120) NOT NULL,
    `openKey` VARCHAR(191) NULL,
    `openingCash` DOUBLE NOT NULL,
    `openedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `closedAt` DATETIME(3) NULL,
    `cashSales` DOUBLE NULL,
    `otherSales` DOUBLE NULL,
    `saleCount` INTEGER NULL,
    `voidedCount` INTEGER NULL,
    `cashRefunds` DOUBLE NULL,
    `expectedCash` DOUBLE NULL,
    `countedCash` DOUBLE NULL,
    `difference` DOUBLE NULL,
    `note` VARCHAR(255) NULL,
    UNIQUE INDEX `CashShift_openKey_key`(`openKey`),
    INDEX `CashShift_cashierId_openedAt_idx`(`cashierId`, `openedAt`),
    INDEX `CashShift_openedAt_idx`(`openedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SaleReturn` ADD CONSTRAINT `SaleReturn_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `SaleReturnItem` ADD CONSTRAINT `SaleReturnItem_returnId_fkey` FOREIGN KEY (`returnId`) REFERENCES `SaleReturn`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
