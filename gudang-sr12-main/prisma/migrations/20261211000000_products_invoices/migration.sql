-- CreateTable
CREATE TABLE `Product` (
    `id` VARCHAR(191) NOT NULL,
    `sku` VARCHAR(100) NOT NULL,
    `name` VARCHAR(300) NOT NULL,
    `category` VARCHAR(120) NOT NULL DEFAULT 'Umum',
    `stock` INTEGER NOT NULL DEFAULT 0,
    `reserved` INTEGER NOT NULL DEFAULT 0,
    `price` DOUBLE NOT NULL DEFAULT 0,
    `location` VARCHAR(120) NOT NULL DEFAULT 'Gudang utama',
    `position` INTEGER NOT NULL DEFAULT 0,
    `sheetStock` INTEGER NULL,
    `sheetPrice` DOUBLE NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Product_sku_key`(`sku`),
    INDEX `Product_position_idx`(`position`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `OutgoingInvoice` (
    `id` VARCHAR(191) NOT NULL,
    `invoiceNo` VARCHAR(40) NOT NULL,
    `productId` VARCHAR(191) NULL,
    `sku` VARCHAR(100) NOT NULL,
    `name` VARCHAR(300) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `price` DOUBLE NOT NULL,
    `receiver` VARCHAR(120) NOT NULL,
    `createdById` VARCHAR(191) NULL,
    `createdByName` VARCHAR(120) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `OutgoingInvoice_invoiceNo_key`(`invoiceNo`),
    INDEX `OutgoingInvoice_createdAt_idx`(`createdAt`),
    INDEX `OutgoingInvoice_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `OutgoingInvoice` ADD CONSTRAINT `OutgoingInvoice_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
