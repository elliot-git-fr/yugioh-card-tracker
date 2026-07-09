-- NOTE: "auth" schema and "auth.users" already exist in Supabase (managed by
-- GoTrue) — intentionally NOT created here. Drizzle generates these
-- statements because auth.users is declared as a stub table (see
-- lib/db/schema/auth.ts) purely so FK constraints can reference it.
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "card_prints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_id" uuid NOT NULL,
	"set_name" text NOT NULL,
	"set_code" text NOT NULL,
	"set_rarity" text,
	"set_rarity_code" text,
	"set_price" numeric(10, 2),
	"tcg_date" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "card_prints_natural_key" UNIQUE("card_id","set_code","set_rarity_code")
);
--> statement-breakpoint
CREATE TABLE "cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ygoprodeck_id" integer NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"frame_type" text,
	"description" text,
	"race" text,
	"attribute" text,
	"archetype" text,
	"atk" integer,
	"def" integer,
	"level" integer,
	"image_url" text,
	"image_url_small" text,
	"ygoprodeck_image_url" text,
	"ygoprodeck_image_url_small" text,
	"image_mirrored_at" timestamp with time zone,
	"raw_data" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cards_ygoprodeck_id_unique" UNIQUE("ygoprodeck_id")
);
--> statement-breakpoint
CREATE TABLE "sets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"number_of_cards" integer,
	"release_date" timestamp with time zone,
	CONSTRAINT "sets_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "user_collection" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"card_print_id" uuid,
	"quantity" integer DEFAULT 1 NOT NULL,
	"condition" text DEFAULT 'near_mint' NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"is_first_edition" boolean DEFAULT false NOT NULL,
	"is_foil" boolean DEFAULT false NOT NULL,
	"purchase_price" numeric(10, 2),
	"estimated_price" numeric(10, 2),
	"storage_location" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"card_print_id" uuid,
	"quantity" integer DEFAULT 1 NOT NULL,
	"rarity" text
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"product_type" text NOT NULL,
	"release_date" timestamp with time zone,
	"image_url" text,
	"source_url" text
);
--> statement-breakpoint
CREATE TABLE "user_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"opened_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "market_watch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"query" text,
	"product_name" text,
	"target_price" numeric(10, 2),
	"source" text,
	"url" text,
	"last_seen_price" numeric(10, 2),
	"status" text DEFAULT 'watching' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_print_id" uuid NOT NULL,
	"source" text NOT NULL,
	"price_low" numeric(10, 2),
	"price_avg" numeric(10, 2),
	"price_trend" numeric(10, 2),
	"currency" text DEFAULT 'EUR' NOT NULL,
	"captured_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_state" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"last_version" text,
	"last_synced_at" timestamp with time zone,
	CONSTRAINT "sync_state_source_unique" UNIQUE("source")
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "card_prints" ADD CONSTRAINT "card_prints_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_collection" ADD CONSTRAINT "user_collection_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_collection" ADD CONSTRAINT "user_collection_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_collection" ADD CONSTRAINT "user_collection_card_print_id_card_prints_id_fk" FOREIGN KEY ("card_print_id") REFERENCES "public"."card_prints"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_cards" ADD CONSTRAINT "product_cards_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_cards" ADD CONSTRAINT "product_cards_card_id_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_cards" ADD CONSTRAINT "product_cards_card_print_id_card_prints_id_fk" FOREIGN KEY ("card_print_id") REFERENCES "public"."card_prints"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_products" ADD CONSTRAINT "user_products_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_products" ADD CONSTRAINT "user_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_watch" ADD CONSTRAINT "market_watch_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_snapshots" ADD CONSTRAINT "price_snapshots_card_print_id_card_prints_id_fk" FOREIGN KEY ("card_print_id") REFERENCES "public"."card_prints"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "card_prints_card_id_idx" ON "card_prints" USING btree ("card_id");--> statement-breakpoint
CREATE INDEX "card_prints_set_code_idx" ON "card_prints" USING btree ("set_code");--> statement-breakpoint
CREATE INDEX "card_prints_set_rarity_idx" ON "card_prints" USING btree ("set_rarity");--> statement-breakpoint
CREATE INDEX "cards_name_idx" ON "cards" USING btree ("name");--> statement-breakpoint
CREATE INDEX "cards_archetype_idx" ON "cards" USING btree ("archetype");--> statement-breakpoint
CREATE INDEX "cards_image_mirrored_at_idx" ON "cards" USING btree ("image_mirrored_at");--> statement-breakpoint
CREATE INDEX "sets_code_idx" ON "sets" USING btree ("code");--> statement-breakpoint
CREATE INDEX "user_collection_user_id_idx" ON "user_collection" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_collection_card_id_idx" ON "user_collection" USING btree ("card_id");--> statement-breakpoint
CREATE INDEX "product_cards_product_id_idx" ON "product_cards" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "products_product_type_idx" ON "products" USING btree ("product_type");--> statement-breakpoint
CREATE INDEX "user_products_user_id_idx" ON "user_products" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "market_watch_user_id_idx" ON "market_watch" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "price_snapshots_card_print_id_idx" ON "price_snapshots" USING btree ("card_print_id");--> statement-breakpoint
CREATE INDEX "audit_logs_user_id_created_at_idx" ON "audit_logs" USING btree ("user_id","created_at");