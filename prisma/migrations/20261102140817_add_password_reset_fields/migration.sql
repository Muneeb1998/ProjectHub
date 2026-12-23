-- AlterTable
ALTER TABLE `users` ADD COLUMN `passwordResetExpiresAt` DATETIME(3) NULL,
    ADD COLUMN `passwordResetTokenHash` CHAR(64) NULL;
