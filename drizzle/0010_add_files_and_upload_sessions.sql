CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"couple_id" uuid NOT NULL REFERENCES "couples"("id"),
	"uploader_id" uuid NOT NULL REFERENCES "participants"("id"),
	"memory_id" uuid REFERENCES "memories"("id"),
	"date_id" uuid REFERENCES "dates"("id"),
	"avatar_of" uuid REFERENCES "participants"("id"),
	"entity_type" text NOT NULL,
	"original_name" text NOT NULL,
	"stored_key" text NOT NULL,
	"bucket" text NOT NULL,
	"extension" text NOT NULL,
	"mime_type" text NOT NULL,
	"file_size" integer NOT NULL,
	"width" integer,
	"height" integer,
	"aspect_ratio" real,
	"duration" real,
	"upload_status" text NOT NULL DEFAULT 'pending',
	"upload_completed_at" timestamp,
	"processing_status" text NOT NULL DEFAULT 'pending',
	"processing_error" text,
	"processed_keys" jsonb,
	"etag" text,
	"version_id" text,
	"storage_provider" text NOT NULL DEFAULT 'hetzner',
	"checksum" text,
	"deleted_at" timestamp,
	"deleted_by" uuid REFERENCES "participants"("id"),
	"trash_expires_at" timestamp,
	"visibility" text NOT NULL DEFAULT 'private',
	"download_count" integer NOT NULL DEFAULT 0,
	"last_accessed_at" timestamp,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);

--> statement-breakpoint
CREATE TABLE "upload_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"file_id" uuid NOT NULL REFERENCES "files"("id") ON DELETE CASCADE,
	"couple_id" uuid NOT NULL REFERENCES "couples"("id"),
	"s3_upload_id" text NOT NULL,
	"bucket" text NOT NULL,
	"key" text NOT NULL,
	"status" text NOT NULL DEFAULT 'active',
	"part_count" integer NOT NULL DEFAULT 0,
	"uploaded_bytes" bigint NOT NULL DEFAULT 0,
	"total_bytes" bigint NOT NULL,
	"parts" jsonb DEFAULT '[]',
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now()
);

--> statement-breakpoint
CREATE INDEX "idx_files_couple" ON "files" ("couple_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX "idx_files_memory" ON "files" ("memory_id") WHERE "deleted_at" IS NULL;
--> statement-breakpoint
CREATE INDEX "idx_files_uploader" ON "files" ("uploader_id");
--> statement-breakpoint
CREATE INDEX "idx_files_checksum" ON "files" ("checksum");
--> statement-breakpoint
CREATE INDEX "idx_files_trash" ON "files" ("trash_expires_at") WHERE "deleted_at" IS NOT NULL;
--> statement-breakpoint
CREATE INDEX "idx_files_upload_status" ON "files" ("upload_status") WHERE "upload_status" != 'completed';
--> statement-breakpoint
CREATE INDEX "idx_upload_sessions_status" ON "upload_sessions" ("status") WHERE "status" = 'active';
--> statement-breakpoint
CREATE INDEX "idx_upload_sessions_expires" ON "upload_sessions" ("expires_at") WHERE "status" IN ('active', 'failed', 'cancelled');
--> statement-breakpoint
CREATE INDEX "idx_upload_sessions_couple" ON "upload_sessions" ("couple_id");

--> statement-breakpoint
ALTER TABLE "photos" ADD COLUMN "file_id" uuid REFERENCES "files"("id");
--> statement-breakpoint
ALTER TABLE "photos" ADD COLUMN "sort_order" integer DEFAULT 0;
