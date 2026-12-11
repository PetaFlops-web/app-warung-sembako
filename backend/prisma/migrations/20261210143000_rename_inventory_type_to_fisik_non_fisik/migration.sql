-- AlterEnum: rename InventoryType values to match fisik / non-fisik without data loss
ALTER TYPE "InventoryType" RENAME VALUE 'TRACKED' TO 'fisik';
ALTER TYPE "InventoryType" RENAME VALUE 'NOT_TRACKED' TO 'non-fisik';
