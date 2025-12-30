-- Add adminTypeId and adminTypeName columns to audittrail table in Azure database
ALTER TABLE `audittrail` 
ADD COLUMN `adminTypeId` INT NULL AFTER `userType`,
ADD COLUMN `adminTypeName` VARCHAR(100) NULL AFTER `adminTypeId`;

-- Add index for adminTypeId
ALTER TABLE `audittrail` 
ADD INDEX `audit_trail_admin_type_id` (`adminTypeId`);

-- Add foreign key constraint to admintype table
ALTER TABLE `audittrail`
ADD CONSTRAINT `audittrail_adminTypeId_fkey` 
FOREIGN KEY (`adminTypeId`) 
REFERENCES `admintype`(`id`) 
ON DELETE SET NULL 
ON UPDATE CASCADE;