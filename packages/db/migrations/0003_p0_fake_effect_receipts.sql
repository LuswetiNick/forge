CREATE TABLE "p0_fake_effect_receipts" (
	"effect_key" text PRIMARY KEY NOT NULL,
	"receipt_id" uuid NOT NULL,
	"applied_at" timestamp(3) with time zone NOT NULL,
	CONSTRAINT "p0_fake_effect_receipts_receipt_unique" UNIQUE("receipt_id")
);
