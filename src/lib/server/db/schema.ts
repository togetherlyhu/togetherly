import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Every submitted date plan. Kept as a single flat table on purpose — this
 * app has no relations, no users, no auth, just a log of romantic plans.
 */
export const datePlans = sqliteTable('date_plans', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	createdAt: integer('created_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date()),

	dateType: text('date_type').notNull(),
	dateTypeCustom: text('date_type_custom'),

	mood: text('mood').notNull(),

	budget: integer('budget').notNull(),

	// ISO date, e.g. "2026-08-14"
	preferredDate: text('preferred_date').notNull(),
	preferredTimeSlot: text('preferred_time_slot').notNull(),
	// 24h "HH:mm", only set when the visitor picks an exact time
	preferredTimeExact: text('preferred_time_exact'),

	indoorOutdoor: text('indoor_outdoor').notNull(),

	food: text('food').notNull(),
	foodCustom: text('food_custom'),

	weather: text('weather').notNull(),
	travelDistance: text('travel_distance').notNull(),
	dressCode: text('dress_code').notNull(),
	surpriseLevel: integer('surprise_level').notNull(),

	notes: text('notes'),

	icsContent: text('ics_content'),

	emailSentAt: integer('email_sent_at', { mode: 'timestamp_ms' })
});

export type DatePlanRecord = typeof datePlans.$inferSelect;
export type NewDatePlanRecord = typeof datePlans.$inferInsert;
