CREATE TABLE IF NOT EXISTS "christmas_challenge_library" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

INSERT INTO "christmas_challenge_library" ("category", "title", "description") VALUES
	('Romantikus', 'Írjatok egymásnak egy titkos mondatot', 'Írjatok egymásnak egy mondatot, ami ma különösen a szíveteket melegíti.'),
	('Játékos', 'Karácsonyi fotókihívás', 'Készítsetek közös fotót egy ünnepi részletről.'),
	('Kreatív', 'Egy közös kívánság', 'Találjatok ki együtt egy apró élményt az ünnepekhez.'),
	('Kapcsolódás', 'Három hálás pillanat', 'Mondjátok el egymásnak, miért hálásak vagytok ma.');

ALTER TABLE "christmas_challenges" ADD COLUMN IF NOT EXISTS "library_id" uuid;
ALTER TABLE "christmas_challenges"
	ADD CONSTRAINT "christmas_challenges_library_fk"
	FOREIGN KEY ("library_id") REFERENCES "christmas_challenge_library"("id")
	ON DELETE set null;

UPDATE "christmas_challenges" AS challenge
SET "library_id" = library."id"
FROM "christmas_challenge_library" AS library
WHERE challenge."library_id" IS NULL
	AND challenge."category" = library."category"
	AND challenge."title" = library."title";
