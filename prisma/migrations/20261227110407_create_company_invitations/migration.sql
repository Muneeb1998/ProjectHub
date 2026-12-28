CREATE TABLE `company_invitations` (
    `id` CHAR(36) NOT NULL,
    `companyId` CHAR(36) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `roleId` CHAR(36) NOT NULL,
    `invitedById` CHAR(36) NOT NULL,
    `tokenHash` CHAR(64) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `acceptedAt` DATETIME(3) NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `company_invitations_tokenHash_key` (`tokenHash`),
    INDEX `company_invitations_companyId_email_createdAt_idx` (`companyId`, `email`, `createdAt`),
    INDEX `company_invitations_companyId_roleId_idx` (`companyId`, `roleId`),
    INDEX `company_invitations_invitedById_idx` (`invitedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `company_invitations`
    ADD CONSTRAINT `company_invitations_companyId_fkey`
    FOREIGN KEY (`companyId`) REFERENCES `companies` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `company_invitations`
    ADD CONSTRAINT `company_invitations_companyId_roleId_fkey`
    FOREIGN KEY (`companyId`, `roleId`) REFERENCES `company_roles` (`companyId`, `id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `company_invitations`
    ADD CONSTRAINT `company_invitations_invitedById_fkey`
    FOREIGN KEY (`invitedById`) REFERENCES `users` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE;
