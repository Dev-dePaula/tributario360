-- AlterTable
ALTER TABLE `TaxClassification` ADD COLUMN `documentTypes` JSON NULL,
    ADD COLUMN `indicators` JSON NULL,
    ADD COLUMN `legalBasis` VARCHAR(191) NULL,
    ADD COLUMN `reviewStatus` ENUM('DRAFT', 'UNDER_REVIEW', 'APPROVED', 'ARCHIVED') NOT NULL DEFAULT 'UNDER_REVIEW',
    ADD COLUMN `taxTypes` JSON NULL;

-- AlterTable
ALTER TABLE `TaxRule` ADD COLUMN `legalBasis` VARCHAR(191) NULL,
    ADD COLUMN `taxType` ENUM('IBS', 'CBS', 'IS', 'ICMS', 'ISS', 'IPI', 'PIS', 'COFINS') NULL;

-- CreateTable
CREATE TABLE `ServiceTaxClassification` (
    `id` VARCHAR(191) NOT NULL,
    `serviceId` VARCHAR(191) NOT NULL,
    `classificationId` VARCHAR(191) NOT NULL,
    `validFrom` DATETIME(3) NOT NULL,
    `validUntil` DATETIME(3) NULL,
    `source` VARCHAR(191) NULL,
    `sourceVersion` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ServiceTaxClassification_serviceId_idx`(`serviceId`),
    INDEX `ServiceTaxClassification_classificationId_idx`(`classificationId`),
    INDEX `ServiceTaxClassification_validFrom_idx`(`validFrom`),
    INDEX `ServiceTaxClassification_validUntil_idx`(`validUntil`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TaxScenario` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `companyId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NULL,
    `name` VARCHAR(191) NOT NULL,
    `type` ENUM('CURRENT', 'TRANSITION', 'REFORM', 'CUSTOM') NOT NULL,
    `referenceDate` DATETIME(3) NOT NULL,
    `validFrom` DATETIME(3) NULL,
    `validUntil` DATETIME(3) NULL,
    `assumptions` JSON NULL,
    `notes` TEXT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TaxScenario_tenantId_idx`(`tenantId`),
    INDEX `TaxScenario_companyId_idx`(`companyId`),
    INDEX `TaxScenario_type_idx`(`type`),
    INDEX `TaxScenario_referenceDate_idx`(`referenceDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `TaxSimulation` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `companyId` VARCHAR(191) NOT NULL,
    `scenarioId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NULL,
    `name` VARCHAR(191) NULL,
    `documentType` VARCHAR(191) NOT NULL,
    `operationType` VARCHAR(191) NOT NULL,
    `referenceDate` DATETIME(3) NOT NULL,
    `subtotal` DECIMAL(15, 2) NOT NULL,
    `discounts` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `freight` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `insurance` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `otherCharges` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `taxableBase` DECIMAL(15, 2) NOT NULL,
    `ibsRate` DECIMAL(10, 6) NOT NULL DEFAULT 0,
    `cbsRate` DECIMAL(10, 6) NOT NULL DEFAULT 0,
    `isRate` DECIMAL(10, 6) NOT NULL DEFAULT 0,
    `ibsAmount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `cbsAmount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `isAmount` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `estimatedCredit` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `totalTax` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    `result` JSON NOT NULL,
    `status` ENUM('DRAFT', 'COMPLETED', 'REVIEWED') NOT NULL DEFAULT 'COMPLETED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `TaxSimulation_tenantId_idx`(`tenantId`),
    INDEX `TaxSimulation_companyId_idx`(`companyId`),
    INDEX `TaxSimulation_scenarioId_idx`(`scenarioId`),
    INDEX `TaxSimulation_referenceDate_idx`(`referenceDate`),
    INDEX `TaxSimulation_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ServiceTaxClassification` ADD CONSTRAINT `ServiceTaxClassification_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `Service`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ServiceTaxClassification` ADD CONSTRAINT `ServiceTaxClassification_classificationId_fkey` FOREIGN KEY (`classificationId`) REFERENCES `TaxClassification`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxScenario` ADD CONSTRAINT `TaxScenario_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxScenario` ADD CONSTRAINT `TaxScenario_companyId_fkey` FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxScenario` ADD CONSTRAINT `TaxScenario_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxSimulation` ADD CONSTRAINT `TaxSimulation_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `Tenant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxSimulation` ADD CONSTRAINT `TaxSimulation_companyId_fkey` FOREIGN KEY (`companyId`) REFERENCES `Company`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxSimulation` ADD CONSTRAINT `TaxSimulation_scenarioId_fkey` FOREIGN KEY (`scenarioId`) REFERENCES `TaxScenario`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `TaxSimulation` ADD CONSTRAINT `TaxSimulation_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

