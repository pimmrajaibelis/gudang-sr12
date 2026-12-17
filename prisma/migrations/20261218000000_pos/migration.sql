ALTER TABLE `User` MODIFY `role` ENUM('OWNER', 'ADMIN', 'STAFF', 'CASHIER') NOT NULL DEFAULT 'STAFF';

CREATE TABLE `Sale` (
    `id` VARCHAR(191) NOT NULL,
    `receiptNo` VARCHAR(40) NOT NULL,
    `clientRef` VARCHAR(64) NOT NULL,
    `method` VARCHAR(16) NOT NULL,
    `subtotal` DOUBLE NOT NULL,
    `discount` DOUBLE NOT NULL DEFAULT 0,
    `total` DOUBLE NOT NULL,
    `paid` DOUBLE NOT NULL,
    `cashierId` VARCHAR(191) NOT NULL,
    `cashierName` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `voidedAt` DATETIME(3) NULL,
    `voidedBy` VARCHAR(120) NULL,
    `voidReason` VARCHAR(255) NULL,
    UNIQUE INDEX `Sale_receiptNo_key`(`receiptNo`),
    UNIQUE INDEX `Sale_clientRef_key`(`clientRef`),
    INDEX `Sale_createdAt_idx`(`createdAt`),
    INDEX `Sale_cashierId_createdAt_idx`(`cashierId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SaleItem` (
    `id` VARCHAR(191) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NULL,
    `sku` VARCHAR(100) NOT NULL,
    `name` VARCHAR(300) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `price` DOUBLE NOT NULL,
    INDEX `SaleItem_saleId_idx`(`saleId`),
    INDEX `SaleItem_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SaleItem` ADD CONSTRAINT `SaleItem_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `SaleItem` ADD CONSTRAINT `SaleItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
