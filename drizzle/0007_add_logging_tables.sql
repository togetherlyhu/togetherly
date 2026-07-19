CREATE TABLE "logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timestamp" timestamp NOT NULL DEFAULT now(),
	"level" text NOT NULL,
	"category" text NOT NULL,
	"event" text NOT NULL,
	"message" text,
	"user_id" uuid,
	"space_id" uuid,
	"request_id" text,
	"session_id" text,
	"ip" text,
	"user_agent" text,
	"route" text,
	"method" text,
	"stack_trace" text,
	"metadata" jsonb,
	"resolved" boolean NOT NULL DEFAULT false,
	"resolved_by" uuid,
	"created_at" timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint
CREATE TABLE "admin_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"log_id" uuid,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"severity" text NOT NULL,
	"user_id" uuid,
	"space_id" uuid,
	"route" text,
	"read" boolean NOT NULL DEFAULT false,
	"read_at" timestamp,
	"created_at" timestamp NOT NULL DEFAULT now()
);--> statement-breakpoint
CREATE INDEX "idx_logs_timestamp" ON "logs" ("timestamp" DESC);--> statement-breakpoint
CREATE INDEX "idx_logs_level" ON "logs" ("level");--> statement-breakpoint
CREATE INDEX "idx_logs_category" ON "logs" ("category");--> statement-breakpoint
CREATE INDEX "idx_logs_user_id" ON "logs" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_logs_space_id" ON "logs" ("space_id");--> statement-breakpoint
CREATE INDEX "idx_logs_request_id" ON "logs" ("request_id");--> statement-breakpoint
CREATE INDEX "idx_logs_resolved" ON "logs" ("resolved");--> statement-breakpoint
CREATE INDEX "idx_notifications_read" ON "admin_notifications" ("read", "created_at" DESC);
