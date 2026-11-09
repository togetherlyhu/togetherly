ALTER TABLE "files" ALTER COLUMN "storage_provider" SET DEFAULT 'r2';
--> statement-breakpoint
UPDATE "files" SET "storage_provider" = 'r2' WHERE "storage_provider" = 'hetzner';
--> statement-breakpoint
ALTER TABLE "upload_sessions" RENAME COLUMN "s3_upload_id" TO "r2_upload_id";