-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(30) NOT NULL,
    `firstName` VARCHAR(80) NOT NULL,
    `lastName` VARCHAR(80) NOT NULL,
    `email` VARCHAR(100) NOT NULL,
    `passwordHash` VARCHAR(120) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `failedLoginAttempts` INTEGER NOT NULL DEFAULT 0,
    `lockedUntil` DATETIME(3) NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `lastLoginIp` VARCHAR(45) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `description` VARCHAR(200) NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `userId` VARCHAR(30) NOT NULL,
    `roleId` VARCHAR(30) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `assignedBy` VARCHAR(30) NULL,

    INDEX `user_roles_roleId_idx`(`roleId`),
    PRIMARY KEY (`userId`, `roleId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(80) NOT NULL,
    `label` VARCHAR(100) NOT NULL,
    `description` VARCHAR(200) NULL,
    `category` VARCHAR(40) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `permissions_name_key`(`name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `roleId` VARCHAR(30) NOT NULL,
    `permissionId` VARCHAR(30) NOT NULL,

    INDEX `role_permissions_permissionId_idx`(`permissionId`),
    PRIMARY KEY (`roleId`, `permissionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `students` (
    `id` VARCHAR(30) NOT NULL,
    `matricule` VARCHAR(40) NOT NULL,
    `firstName` VARCHAR(80) NOT NULL,
    `lastName` VARCHAR(80) NOT NULL,
    `dateOfBirth` DATETIME(3) NULL,
    `placeOfBirth` VARCHAR(120) NULL,
    `gender` VARCHAR(15) NULL,
    `email` VARCHAR(100) NULL,
    `phone` VARCHAR(25) NULL,
    `formation` VARCHAR(100) NULL,
    `level` VARCHAR(40) NULL,
    `address` VARCHAR(200) NULL,
    `nationality` VARCHAR(60) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `students_matricule_key`(`matricule`),
    INDEX `students_lastName_firstName_idx`(`lastName`, `firstName`),
    INDEX `students_formation_idx`(`formation`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `templates` (
    `id` VARCHAR(30) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `slug` VARCHAR(60) NOT NULL,
    `description` VARCHAR(200) NULL,
    `primaryColor` VARCHAR(20) NOT NULL DEFAULT '#0f2c5c',
    `accentColor` VARCHAR(20) NOT NULL DEFAULT '#c9a227',
    `secondaryColor` VARCHAR(20) NOT NULL DEFAULT '#8b1a1a',
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `templates_name_key`(`name`),
    UNIQUE INDEX `templates_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `logos` (
    `id` VARCHAR(30) NOT NULL,
    `filename` VARCHAR(200) NOT NULL,
    `filepath` VARCHAR(400) NOT NULL,
    `mimetype` VARCHAR(80) NOT NULL,
    `size` INTEGER NOT NULL,
    `side` VARCHAR(10) NOT NULL,
    `attestationId` VARCHAR(30) NULL,
    `uploadedById` VARCHAR(30) NULL,
    `uploadedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `logos_attestationId_idx`(`attestationId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attestations` (
    `id` VARCHAR(30) NOT NULL,
    `attestationNumber` VARCHAR(40) NOT NULL,
    `verificationCode` VARCHAR(25) NOT NULL,
    `studentId` VARCHAR(30) NOT NULL,
    `createdById` VARCHAR(30) NOT NULL,
    `revokedById` VARCHAR(30) NULL,
    `templateId` VARCHAR(30) NULL,
    `academicYear` VARCHAR(20) NOT NULL,
    `formation` VARCHAR(100) NOT NULL,
    `level` VARCHAR(40) NULL,
    `diploma` VARCHAR(100) NULL,
    `domaine` VARCHAR(100) NULL,
    `mention` VARCHAR(40) NULL,
    `mention1` VARCHAR(80) NULL,
    `parcours` VARCHAR(100) NULL,
    `establishment` VARCHAR(150) NOT NULL,
    `directorName` VARCHAR(100) NULL,
    `presidentName` VARCHAR(100) NULL,
    `issueDate` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `signedAt` DATETIME(3) NULL,
    `status` ENUM('DRAFT', 'VALIDATED', 'SIGNED', 'DELIVERED', 'ACTIVE', 'ARCHIVED', 'REVOKED') NOT NULL DEFAULT 'DRAFT',
    `currentHash` VARCHAR(64) NULL,
    `currentVersion` INTEGER NOT NULL DEFAULT 1,
    `pdfPath` VARCHAR(400) NULL,
    `qrCodePath` VARCHAR(400) NULL,
    `qrCodeData` TEXT NULL,
    `revokedAt` DATETIME(3) NULL,
    `revocationReason` VARCHAR(400) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `attestations_attestationNumber_key`(`attestationNumber`),
    UNIQUE INDEX `attestations_verificationCode_key`(`verificationCode`),
    INDEX `attestations_studentId_idx`(`studentId`),
    INDEX `attestations_createdById_idx`(`createdById`),
    INDEX `attestations_revokedById_idx`(`revokedById`),
    INDEX `attestations_templateId_idx`(`templateId`),
    INDEX `attestations_status_idx`(`status`),
    INDEX `attestations_academicYear_idx`(`academicYear`),
    INDEX `attestations_issueDate_idx`(`issueDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attestation_versions` (
    `id` VARCHAR(30) NOT NULL,
    `attestationId` VARCHAR(30) NOT NULL,
    `versionNumber` INTEGER NOT NULL,
    `dataSnapshot` JSON NOT NULL,
    `hash` VARCHAR(64) NOT NULL,
    `createdById` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `attestation_versions_hash_idx`(`hash`),
    UNIQUE INDEX `attestation_versions_attestationId_versionNumber_key`(`attestationId`, `versionNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `signatures` (
    `id` VARCHAR(30) NOT NULL,
    `attestationId` VARCHAR(30) NOT NULL,
    `versionNumber` INTEGER NOT NULL,
    `algorithm` VARCHAR(30) NOT NULL DEFAULT 'Ed25519',
    `hash` VARCHAR(64) NOT NULL,
    `signature` TEXT NOT NULL,
    `publicKeyId` VARCHAR(80) NULL,
    `signedById` VARCHAR(30) NULL,
    `signedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `isValid` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `signatures_attestationId_key`(`attestationId`),
    INDEX `signatures_hash_idx`(`hash`),
    INDEX `signatures_signedAt_idx`(`signedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification_logs` (
    `id` VARCHAR(30) NOT NULL,
    `attestationId` VARCHAR(30) NULL,
    `userId` VARCHAR(30) NULL,
    `method` ENUM('QR_CODE', 'ATTESTATION_NUMBER', 'VERIFICATION_CODE', 'DIRECT_LINK') NOT NULL,
    `status` ENUM('SUCCESS', 'FAILED', 'REVOKED', 'INVALID') NOT NULL,
    `verificationCode` VARCHAR(25) NULL,
    `signatureValid` BOOLEAN NULL,
    `integrityValid` BOOLEAN NULL,
    `statusValid` BOOLEAN NULL,
    `failureReason` VARCHAR(300) NULL,
    `ipAddress` VARCHAR(45) NULL,
    `userAgent` TEXT NULL,
    `verifiedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `verification_logs_attestationId_idx`(`attestationId`),
    INDEX `verification_logs_userId_idx`(`userId`),
    INDEX `verification_logs_status_idx`(`status`),
    INDEX `verification_logs_method_idx`(`method`),
    INDEX `verification_logs_verifiedAt_idx`(`verifiedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `attestationId` VARCHAR(30) NULL,
    `action` ENUM('LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'PASSWORD_CHANGED', 'CREATE_USER', 'UPDATE_USER', 'DELETE_USER', 'ACTIVATE_USER', 'DEACTIVATE_USER', 'CREATE_ROLE', 'UPDATE_ROLE', 'DELETE_ROLE', 'CREATE_PERMISSION', 'UPDATE_PERMISSION', 'DELETE_PERMISSION', 'CREATE_STUDENT', 'UPDATE_STUDENT', 'DELETE_STUDENT', 'IMPORT_STUDENTS', 'CREATE_ATTESTATION', 'UPDATE_ATTESTATION', 'VALIDATE_ATTESTATION', 'SIGN_ATTESTATION', 'DELIVER_ATTESTATION', 'REVOKE_ATTESTATION', 'ARCHIVE_ATTESTATION', 'GENERATE_PDF', 'GENERATE_QR', 'DOWNLOAD_PDF', 'UPLOAD_LOGO', 'DELETE_LOGO', 'CHANGE_TEMPLATE', 'VERIFICATION_ATTEMPT', 'SECURITY_ACTION') NOT NULL,
    `entityType` VARCHAR(40) NULL,
    `entityId` VARCHAR(30) NULL,
    `description` TEXT NULL,
    `metadata` JSON NULL,
    `ipAddress` VARCHAR(45) NULL,
    `userAgent` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_userId_idx`(`userId`),
    INDEX `audit_logs_attestationId_idx`(`attestationId`),
    INDEX `audit_logs_action_idx`(`action`),
    INDEX `audit_logs_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `audit_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notifications` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NOT NULL,
    `type` ENUM('ATTESTATION_CREATED', 'ATTESTATION_VALIDATED', 'ATTESTATION_SIGNED', 'ATTESTATION_DELIVERED', 'ATTESTATION_REVOKED', 'SECURITY_ALERT', 'SYSTEM', 'USER_CREATED', 'STUDENT_IMPORTED') NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `message` TEXT NOT NULL,
    `link` VARCHAR(300) NULL,
    `isRead` BOOLEAN NOT NULL DEFAULT false,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notifications_userId_idx`(`userId`),
    INDEX `notifications_isRead_idx`(`isRead`),
    INDEX `notifications_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `security_events` (
    `id` VARCHAR(30) NOT NULL,
    `userId` VARCHAR(30) NULL,
    `type` ENUM('FAILED_LOGIN', 'MULTIPLE_FAILED_LOGINS', 'EXCESSIVE_VERIFICATIONS', 'SUSPICIOUS_ACTIVITY', 'UNAUTHORIZED_ACCESS', 'INVALID_SIGNATURE', 'INVALID_ATTESTATION', 'RATE_LIMIT_EXCEEDED', 'ACCOUNT_LOCKED') NOT NULL,
    `severity` VARCHAR(15) NOT NULL DEFAULT 'LOW',
    `description` TEXT NULL,
    `ipAddress` VARCHAR(45) NULL,
    `userAgent` TEXT NULL,
    `metadata` JSON NULL,
    `resolved` BOOLEAN NOT NULL DEFAULT false,
    `resolvedAt` DATETIME(3) NULL,
    `resolvedBy` VARCHAR(30) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `security_events_userId_idx`(`userId`),
    INDEX `security_events_type_idx`(`type`),
    INDEX `security_events_resolved_idx`(`resolved`),
    INDEX `security_events_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permissionId_fkey` FOREIGN KEY (`permissionId`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `logos` ADD CONSTRAINT `logos_attestationId_fkey` FOREIGN KEY (`attestationId`) REFERENCES `attestations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attestations` ADD CONSTRAINT `attestations_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attestations` ADD CONSTRAINT `attestations_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attestations` ADD CONSTRAINT `attestations_revokedById_fkey` FOREIGN KEY (`revokedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attestations` ADD CONSTRAINT `attestations_templateId_fkey` FOREIGN KEY (`templateId`) REFERENCES `templates`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attestation_versions` ADD CONSTRAINT `attestation_versions_attestationId_fkey` FOREIGN KEY (`attestationId`) REFERENCES `attestations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `signatures` ADD CONSTRAINT `signatures_attestationId_fkey` FOREIGN KEY (`attestationId`) REFERENCES `attestations`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_logs` ADD CONSTRAINT `verification_logs_attestationId_fkey` FOREIGN KEY (`attestationId`) REFERENCES `attestations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `verification_logs` ADD CONSTRAINT `verification_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_attestationId_fkey` FOREIGN KEY (`attestationId`) REFERENCES `attestations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `notifications` ADD CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `security_events` ADD CONSTRAINT `security_events_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
