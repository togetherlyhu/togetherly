CREATE TABLE IF NOT EXISTS "stripe_customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"participant_id" uuid NOT NULL REFERENCES "participants"("id") ON DELETE CASCADE,
	"couple_id" uuid NOT NULL REFERENCES "couples"("id") ON DELETE CASCADE,
	"stripe_customer_id" text NOT NULL,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stripe_customers_stripe_customer_uq" ON "stripe_customers" ("stripe_customer_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stripe_customers_participant_uq" ON "stripe_customers" ("participant_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"couple_id" uuid NOT NULL REFERENCES "couples"("id") ON DELETE CASCADE,
	"billing_owner_participant_id" uuid NOT NULL REFERENCES "participants"("id"),
	"stripe_customer_id" text NOT NULL,
	"stripe_subscription_id" text NOT NULL,
	"stripe_price_id" text NOT NULL,
	"plan" text NOT NULL,
	"status" text NOT NULL,
	"current_period_start" timestamp,
	"current_period_end" timestamp,
	"cancel_at_period_end" boolean NOT NULL DEFAULT false,
	"canceled_at" timestamp,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_stripe_subscription_uq" ON "subscriptions" ("stripe_subscription_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscriptions_couple_idx" ON "subscriptions" ("couple_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "subscriptions_billing_owner_idx" ON "subscriptions" ("billing_owner_participant_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "stripe_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"stripe_event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"processing_status" text NOT NULL DEFAULT 'pending',
	"payload" jsonb,
	"error_message" text,
	"processed_at" timestamp,
	"created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "stripe_events_stripe_event_uq" ON "stripe_events" ("stripe_event_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "subscription_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"subscription_id" uuid REFERENCES "subscriptions"("id") ON DELETE SET NULL,
	"couple_id" uuid REFERENCES "couples"("id") ON DELETE SET NULL,
	"event_type" text NOT NULL,
	"previous_status" text,
	"new_status" text,
	"metadata" jsonb,
	"created_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "couple_entitlements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"couple_id" uuid NOT NULL REFERENCES "couples"("id") ON DELETE CASCADE,
	"entitlement_type" text NOT NULL,
	"active" boolean NOT NULL DEFAULT false,
	"source_subscription_id" uuid REFERENCES "subscriptions"("id") ON DELETE SET NULL,
	"valid_from" timestamp,
	"valid_until" timestamp,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "couple_entitlements_couple_type_uq" ON "couple_entitlements" ("couple_id", "entitlement_type");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "couple_entitlements_couple_idx" ON "couple_entitlements" ("couple_id");