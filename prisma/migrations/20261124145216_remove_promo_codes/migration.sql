-- Remove the relation before dropping the promo-code data.
ALTER TABLE "Order" DROP CONSTRAINT "Order_promoCodeId_fkey";

ALTER TABLE "Order"
  DROP COLUMN "discount",
  DROP COLUMN "promoCodeId";

DROP TABLE "PromoCode";

DROP TYPE "DiscountType";
