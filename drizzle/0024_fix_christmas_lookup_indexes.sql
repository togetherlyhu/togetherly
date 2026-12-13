DROP INDEX IF EXISTS "christmas_gift_recipient_idx";
CREATE INDEX IF NOT EXISTS "christmas_gift_recipient_idx" ON "christmas_gifts" ("recipient_id", "opened_at");

DROP INDEX IF EXISTS "christmas_wishlist_owner_idx";
CREATE INDEX IF NOT EXISTS "christmas_wishlist_owner_idx" ON "christmas_wishlist_items" ("owner_id", "created_at");

DROP INDEX IF EXISTS "christmas_letter_recipient_idx";
CREATE INDEX IF NOT EXISTS "christmas_letter_recipient_idx" ON "christmas_letters" ("recipient_id", "scheduled_at");
