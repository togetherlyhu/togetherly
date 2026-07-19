ALTER TABLE "logs" ADD COLUMN "source" text NOT NULL DEFAULT 'server';--> statement-breakpoint
CREATE INDEX "logs_source_idx" ON "logs" USING btree ("source");
