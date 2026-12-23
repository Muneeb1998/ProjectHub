-- AlterTable
ALTER TABLE `users` ADD COLUMN `emailVerificationExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `emailVerificationTokenHash` CHAR(64) NULL,
    ADD COLUMN `emailVerifiedAt` DATETIME(3) NULL,
    ADD COLUMN `language` VARCHAR(2) NOT NULL DEFAULT 'de',
    ADD COLUMN `theme` VARCHAR(10) NOT NULL DEFAULT 'system';

-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(128) NOT NULL,
    `data` LONGTEXT NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `sessions_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
