-- CreateTable
CREATE TABLE `QrLogin` (
    `id` VARCHAR(191) NOT NULL,
    `token` VARCHAR(64) NOT NULL,
    `secretHash` VARCHAR(64) NOT NULL,
    `status` VARCHAR(16) NOT NULL DEFAULT 'pending',
    `userId` VARCHAR(191) NULL,
    `remember` BOOLEAN NOT NULL DEFAULT false,
    `reqIp` VARCHAR(64) NULL,
    `reqAgent` VARCHAR(255) NULL,
    `scannedAt` DATETIME(3) NULL,
    `approvedAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `QrLogin_token_key`(`token`),
    INDEX `QrLogin_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
