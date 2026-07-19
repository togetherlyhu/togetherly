CREATE TABLE "changelog_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"short_description" text,
	"content" text,
	"category" text NOT NULL DEFAULT 'feature',
	"icon" text,
	"status" text NOT NULL DEFAULT 'draft',
	"featured" boolean DEFAULT false NOT NULL,
	"notify_users" boolean DEFAULT false NOT NULL,
	"show_popup" boolean DEFAULT false NOT NULL,
	"published_at" timestamp,
	"created_by" uuid,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint
CREATE TABLE "changelog_reads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"participant_id" uuid NOT NULL,
	"changelog_entry_id" uuid NOT NULL,
	"read_at" timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint
CREATE UNIQUE INDEX "idx_changelog_slug" ON "changelog_entries" ("slug");--> statement-breakpoint
CREATE INDEX "idx_changelog_version" ON "changelog_entries" ("version");--> statement-breakpoint
CREATE INDEX "idx_changelog_category" ON "changelog_entries" ("category");--> statement-breakpoint
CREATE INDEX "idx_changelog_status" ON "changelog_entries" ("status");--> statement-breakpoint
CREATE INDEX "idx_changelog_published_at" ON "changelog_entries" ("published_at" DESC);--> statement-breakpoint
CREATE INDEX "idx_changelog_featured" ON "changelog_entries" ("featured");--> statement-breakpoint
CREATE UNIQUE INDEX "idx_changelog_reads_unique" ON "changelog_reads" ("participant_id", "changelog_entry_id");
