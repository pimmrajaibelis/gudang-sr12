-- AlterTable: streak harian (api Dusi). lastStreakDate = tanggal WIB (YYYY-MM-DD) check-in terakhir.
ALTER TABLE `User`
    ADD COLUMN `streakCount` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `bestStreak` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `lastStreakDate` VARCHAR(10) NULL;
