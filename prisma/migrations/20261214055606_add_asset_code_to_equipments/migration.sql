/*
  Warnings:

  - A unique constraint covering the columns `[assetCode]` on the table `equipments` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE `equipments` ADD COLUMN `assetCode` VARCHAR(20) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `equipments_assetCode_key` ON `equipments`(`assetCode`);
