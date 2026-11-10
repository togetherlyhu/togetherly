CREATE TABLE "admin_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"permissions" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp NOT NULL DEFAULT now(),
	"updated_at" timestamp NOT NULL DEFAULT now(),
	CONSTRAINT "admin_roles_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "participant_admin_roles" (
	"participant_id" uuid NOT NULL,
	"role_id" uuid NOT NULL,
	"created_at" timestamp NOT NULL DEFAULT now(),
	CONSTRAINT "participant_admin_roles_participant_id_role_id_pk" PRIMARY KEY("participant_id","role_id")
);
--> statement-breakpoint
ALTER TABLE "participant_admin_roles" ADD CONSTRAINT "participant_admin_roles_participant_id_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."participants"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "participant_admin_roles" ADD CONSTRAINT "participant_admin_roles_role_id_admin_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."admin_roles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
INSERT INTO "admin_roles" ("name", "permissions") VALUES
('super_admin', '["users.view","users.edit","users.suspend","couples.view","couples.manage","content.view","content.moderate","analytics.view","audit.view","notifications.manage","system.view","settings.manage","admins.manage"]'::jsonb),
('admin', '["users.view","users.edit","users.suspend","couples.view","couples.manage","content.view","content.moderate","analytics.view","audit.view","notifications.manage","system.view","settings.manage"]'::jsonb),
('moderator', '["users.view","couples.view","content.view","content.moderate","notifications.manage"]'::jsonb),
('support', '["users.view","couples.view","content.view","audit.view"]'::jsonb),
('read_only', '["users.view","couples.view","content.view","analytics.view","audit.view","system.view"]'::jsonb)
ON CONFLICT ("name") DO NOTHING;
--> statement-breakpoint
INSERT INTO "participant_admin_roles" ("participant_id", "role_id")
SELECT p.id, r.id
FROM participants p
CROSS JOIN admin_roles r
WHERE p.role = 'admin' AND r.name = 'super_admin'
ON CONFLICT DO NOTHING;