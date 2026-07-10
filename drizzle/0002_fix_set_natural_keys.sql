ALTER TABLE "card_prints" DROP CONSTRAINT "card_prints_natural_key";--> statement-breakpoint
ALTER TABLE "sets" DROP CONSTRAINT "sets_code_unique";--> statement-breakpoint
ALTER TABLE "card_prints" ALTER COLUMN "set_rarity" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "card_prints" ALTER COLUMN "set_rarity" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "card_prints" ADD CONSTRAINT "card_prints_natural_key" UNIQUE("card_id","set_code","set_name","set_rarity");--> statement-breakpoint
ALTER TABLE "sets" ADD CONSTRAINT "sets_name_unique" UNIQUE("name");