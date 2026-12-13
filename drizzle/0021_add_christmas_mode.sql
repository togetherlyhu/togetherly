CREATE TABLE IF NOT EXISTS "christmas_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"participant_id" uuid NOT NULL,
	"mode" text DEFAULT 'auto' NOT NULL,
	"snowfall" boolean DEFAULT true NOT NULL,
	"decorations" boolean DEFAULT true NOT NULL,
	"fairy_lights" boolean DEFAULT true NOT NULL,
	"sound_effects" boolean DEFAULT true NOT NULL,
	"background_music" boolean DEFAULT false NOT NULL,
	"magic_particles" boolean DEFAULT false NOT NULL,
	"animations" boolean DEFAULT true NOT NULL,
	"countdown" boolean DEFAULT false NOT NULL,
	"music_volume" integer DEFAULT 35 NOT NULL,
	"sfx_volume" integer DEFAULT 70 NOT NULL,
	"christmas_notifications" boolean DEFAULT true NOT NULL,
	"quiet_hours_start" text DEFAULT '22:00' NOT NULL,
	"quiet_hours_end" text DEFAULT '08:00' NOT NULL,
	"intro_seen" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_preferences" ADD CONSTRAINT "christmas_preferences_participant_fk"
FOREIGN KEY ("participant_id") REFERENCES "participants"("id") ON DELETE cascade;
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_preferences_participant_uq" ON "christmas_preferences" ("participant_id");

CREATE TABLE IF NOT EXISTS "christmas_content" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"locale" text DEFAULT 'hu-HU' NOT NULL,
	"title" text,
	"body" text NOT NULL,
	"category" text,
	"day_number" integer,
	"asset_url" text,
	"starts_at" timestamp,
	"ends_at" timestamp,
	"status" text DEFAULT 'draft' NOT NULL,
	"plus_only" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_content" ADD CONSTRAINT "christmas_content_created_by_fk"
FOREIGN KEY ("created_by") REFERENCES "participants"("id");
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_content_type_day_uq" ON "christmas_content" ("type", "day_number");

CREATE TABLE IF NOT EXISTS "christmas_advent_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"day_number" integer NOT NULL,
	"opened_at" timestamp NOT NULL,
	"year" integer NOT NULL
);
ALTER TABLE "christmas_advent_progress" ADD CONSTRAINT "christmas_advent_couple_fk"
FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_advent_progress" ADD CONSTRAINT "christmas_advent_participant_fk"
FOREIGN KEY ("participant_id") REFERENCES "participants"("id") ON DELETE cascade;
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_advent_progress_uq"
ON "christmas_advent_progress" ("couple_id", "participant_id", "year", "day_number");

CREATE TABLE IF NOT EXISTS "christmas_gifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"gift_type" text NOT NULL,
	"message" text,
	"plus_design" boolean DEFAULT false NOT NULL,
	"opened_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_gifts" ADD CONSTRAINT "christmas_gifts_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_gifts" ADD CONSTRAINT "christmas_gifts_sender_fk" FOREIGN KEY ("sender_id") REFERENCES "participants"("id") ON DELETE cascade;
ALTER TABLE "christmas_gifts" ADD CONSTRAINT "christmas_gifts_recipient_fk" FOREIGN KEY ("recipient_id") REFERENCES "participants"("id") ON DELETE cascade;
CREATE INDEX IF NOT EXISTS "christmas_gift_recipient_idx" ON "christmas_gifts" ("recipient_id", "opened_at");

CREATE TABLE IF NOT EXISTS "christmas_wishlist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"owner_id" uuid NOT NULL,
	"title" text NOT NULL,
	"note" text,
	"product_url" text,
	"image_url" text,
	"priority" integer DEFAULT 2 NOT NULL,
	"visibility" text DEFAULT 'shared' NOT NULL,
	"reserved_by_id" uuid,
	"reserved_at" timestamp,
	"purchased" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_wishlist_items" ADD CONSTRAINT "christmas_wishlist_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_wishlist_items" ADD CONSTRAINT "christmas_wishlist_owner_fk" FOREIGN KEY ("owner_id") REFERENCES "participants"("id") ON DELETE cascade;
ALTER TABLE "christmas_wishlist_items" ADD CONSTRAINT "christmas_wishlist_reserved_fk" FOREIGN KEY ("reserved_by_id") REFERENCES "participants"("id") ON DELETE set null;
CREATE INDEX IF NOT EXISTS "christmas_wishlist_owner_idx" ON "christmas_wishlist_items" ("owner_id", "created_at");

CREATE TABLE IF NOT EXISTS "christmas_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"date_key" text NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"completed_by_a" boolean DEFAULT false NOT NULL,
	"completed_by_b" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_challenges" ADD CONSTRAINT "christmas_challenges_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_challenges_couple_date_uq" ON "christmas_challenges" ("couple_id", "date_key");

CREATE TABLE IF NOT EXISTS "christmas_letters" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"recipient_id" uuid NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"scheduled_at" timestamp NOT NULL,
	"delivered_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_letters" ADD CONSTRAINT "christmas_letters_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_letters" ADD CONSTRAINT "christmas_letters_sender_fk" FOREIGN KEY ("sender_id") REFERENCES "participants"("id") ON DELETE cascade;
ALTER TABLE "christmas_letters" ADD CONSTRAINT "christmas_letters_recipient_fk" FOREIGN KEY ("recipient_id") REFERENCES "participants"("id") ON DELETE cascade;
CREATE INDEX IF NOT EXISTS "christmas_letter_recipient_idx" ON "christmas_letters" ("recipient_id", "scheduled_at");

CREATE TABLE IF NOT EXISTS "christmas_trees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"year" integer NOT NULL,
	"state" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_trees" ADD CONSTRAINT "christmas_trees_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_trees" ADD CONSTRAINT "christmas_trees_updated_by_fk" FOREIGN KEY ("updated_by") REFERENCES "participants"("id");
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_tree_couple_year_uq" ON "christmas_trees" ("couple_id", "year");

CREATE TABLE IF NOT EXISTS "christmas_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"icon" text DEFAULT 'gift' NOT NULL,
	"secret" boolean DEFAULT false NOT NULL,
	"plus_reward" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_achievement_key_uq" ON "christmas_achievements" ("key");

CREATE TABLE IF NOT EXISTS "christmas_participant_achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"couple_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"achievement_id" uuid NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"unlocked_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
ALTER TABLE "christmas_participant_achievements" ADD CONSTRAINT "christmas_participant_achievements_couple_fk" FOREIGN KEY ("couple_id") REFERENCES "couples"("id") ON DELETE cascade;
ALTER TABLE "christmas_participant_achievements" ADD CONSTRAINT "christmas_participant_achievements_participant_fk" FOREIGN KEY ("participant_id") REFERENCES "participants"("id") ON DELETE cascade;
ALTER TABLE "christmas_participant_achievements" ADD CONSTRAINT "christmas_participant_achievements_achievement_fk" FOREIGN KEY ("achievement_id") REFERENCES "christmas_achievements"("id") ON DELETE cascade;
CREATE UNIQUE INDEX IF NOT EXISTS "christmas_participant_achievement_uq" ON "christmas_participant_achievements" ("participant_id", "achievement_id");

WITH advent_days(day_number, title, body) AS (VALUES
	(1, 'Első adventi csoda', 'Ma csak egy percet adj a párodnak a világ minden zajából.'),
	(2, 'Tartsuk meg a lágy pillanatokat', 'Írjatok egy-egy kedves emléket, amit idén a legszívesebben őriztek meg.'),
	(3, 'Apró romantika', 'Mondjátok el egymásnak, miért jó ma otthon lenni ketten.'),
	(4, 'Közös fény', 'Válasszatok egy közös karácsonyi dallamot és hallgassátok meg együtt.'),
	(5, 'Szeretetbe csomagolva', 'Írjatok egy apró szeretetlevelet, amit később újra elővehettek.'),
	(6, 'Mikulásos mosoly', 'Küldjetek egymásnak egy vicces, de kedves jelzőt.'),
	(7, 'Közös teakeresés', 'Válasszatok egy fűszert vagy ízt, és tegyetek hozzá egy közös karácsonyi teát.'),
	(8, 'Bátor őszinteség', 'Mondjatok el egy apró vágyat a közös jövőtől.'),
	(9, 'Meleg ölelés', 'Két perc teljes figyelem: ölelés, szemkontaktus, semmi telefon.'),
	(10, 'Karácsonyi képzelet', 'Rajzoljatok vagy írjatok le egy álomot a következő közös karácsonyra.'),
	(11, 'Apró ajándék', 'Cseréljetek egy virtuális ajándékot, még ha csak egy ölelés is.'),
	(12, 'Együtt a konyhában', 'Válasszatok egy könnyű ünnepi ételt vagy süteményt.'),
	(13, 'Játékos pillanat', 'Találjatok ki egy közös mondatot, ami aznap a legnagyobb nevetést hozza.'),
	(14, 'Szeretetnyelv', 'Mutassátok meg, hogyan szeretitek a legjobban megmondani, hogy fontos vagy.'),
	(15, 'Múlt és jövő', 'Válasszatok egy kedves emléket és egy közös célt a következő évre.'),
	(16, 'Arany fények', 'Képzeljétek el együtt a legmelegebb karácsonyi estét.'),
	(17, 'Őszinte hálaközlés', 'Mondjatok egymásnak három dolgot, amiért hálásak vagytok.'),
	(18, 'Közös fotó', 'Vegyétek elő egy régi közös képet, és meséljétek el újra a történetét.'),
	(19, 'Pihenő', 'Terveztek egy telefonmentes, öt perces közös estét.'),
	(20, 'Jövőbeli varázs', 'Írjatok le egy közös vágyadat, ami az ünnepek után is izgalmas marad.'),
	(21, 'A legszebb ajándék', 'Mondd el, mit jelent számodra, hogy őt választhattad társadnak.'),
	(22, 'Csendes közelség', 'Üljetek egymás mellett egy percig szó nélkül, csak a pillanatban maradva.'),
	(23, 'Karácsonyi kívánság', 'Küldjetek egymásnak egy titkos kívánságot a holnapra.'),
	(24, 'Szenteste', 'Nézzetek egymás szemébe és mondjátok ki: együtt is jó, hogy idáig jutottatok.')
)
INSERT INTO "christmas_content" ("type", "locale", "title", "body", "day_number", "status")
SELECT 'advent', 'hu-HU', title, body, day_number, 'published' FROM advent_days
ON CONFLICT ("type", "day_number") DO NOTHING;

INSERT INTO "christmas_achievements" ("key", "title", "description", "icon", "secret")
VALUES
	('advent-opener', 'Adventi felfedező', 'Megnyitottad az első adventi ablakot.', 'calendar', false),
	('gift-giver', 'Ajándékadó', 'Virtuális ajándékot küldtél a párodnak.', 'gift', false),
	('challenge-complete', 'Együtt ügyesek', 'Elvégeztetek egy napi párkihívást.', 'heart', false),
	('letter-sender', 'Szívből írt levél', 'Ütemezett szerelmes levelet küldtél.', 'mail', false)
ON CONFLICT ("key") DO NOTHING;
