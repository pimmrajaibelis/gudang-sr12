-- AlterTable: kolom autentikasi & role (OWNER / ADMIN / STAFF)
ALTER TABLE `User`
    ADD COLUMN `passwordHash` VARCHAR(255) NULL,
    ADD COLUMN `role` ENUM('OWNER', 'ADMIN', 'STAFF') NOT NULL DEFAULT 'STAFF',
    ADD COLUMN `lastLoginAt` DATETIME(3) NULL;
