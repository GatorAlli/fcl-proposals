CREATE TABLE "proposal_values" (
	"sl" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "proposal_values_sl_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"proposalId" integer NOT NULL,
	"position" integer NOT NULL,
	"description" varchar,
	"amountOriginal" numeric(18,2) NOT NULL,
	"currency" varchar NOT NULL,
	"amountBdt" numeric(18,2) NOT NULL,
	CONSTRAINT "proposal_values_proposal_id_position_key" UNIQUE("proposalId","position"),
	CONSTRAINT "proposal_values_currency_check" CHECK ("currency" in ('USD', 'SGD', 'EUR', 'GBP', 'BDT'))
);
--> statement-breakpoint
ALTER TABLE "proposal_values" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "proposal_values" ADD CONSTRAINT "proposal_values_proposalId_proposals_sl_fkey" FOREIGN KEY ("proposalId") REFERENCES "proposals"("sl") ON DELETE CASCADE;--> statement-breakpoint
-- Carry each existing single value over as the first value line.
INSERT INTO "proposal_values" ("proposalId", "position", "amountOriginal", "currency", "amountBdt") SELECT "sl", 0, "valueOriginal", "valueCurrency", "valueBdt" FROM "proposals" WHERE "valueOriginal" IS NOT NULL AND "valueCurrency" IS NOT NULL AND "valueBdt" IS NOT NULL;
