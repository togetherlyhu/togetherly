import { integer, pgTable, text, timestamp, uuid, jsonb, boolean } from 'drizzle-orm/pg-core';

// ─── Couples ────────────────────────────────────────────────────────────────

export const couples = pgTable('couples', {
	id: uuid('id').defaultRandom().primaryKey(),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	name: text('name'),
	displayName: text('display_name'),
	settings: jsonb('settings')
});

export type CoupleRecord = typeof couples.$inferSelect;
export type NewCoupleRecord = typeof couples.$inferInsert;

// ─── Participants ───────────────────────────────────────────────────────────

export const participants = pgTable('participants', {
	id: uuid('id').defaultRandom().primaryKey(),
	coupleId: uuid('couple_id').references(() => couples.id),
	name: text('name').notNull(),
	email: text('email').notNull(),
	role: text('role').notNull(),
	verifiedAt: timestamp('verified_at', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type ParticipantRecord = typeof participants.$inferSelect;
export type NewParticipantRecord = typeof participants.$inferInsert;

// ─── Verification Codes ─────────────────────────────────────────────────────

export const verificationCodes = pgTable('verification_codes', {
	id: uuid('id').defaultRandom().primaryKey(),
	participantId: uuid('participant_id').references(() => participants.id),
	pendingEmail: text('pending_email'),
	codeHash: text('code_hash').notNull(),
	expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
	usedAt: timestamp('used_at', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type VerificationCodeRecord = typeof verificationCodes.$inferSelect;

// ─── Sessions ───────────────────────────────────────────────────────────────

export const sessions = pgTable('sessions', {
	id: uuid('id').defaultRandom().primaryKey(),
	participantId: uuid('participant_id')
		.notNull()
		.references(() => participants.id),
	tokenHash: text('token_hash').notNull(),
	expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent')
});

export type SessionRecord = typeof sessions.$inferSelect;

// ─── Dates ──────────────────────────────────────────────────────────────────

export const dates = pgTable('dates', {
	id: uuid('id').defaultRandom().primaryKey(),
	coupleId: uuid('couple_id')
		.notNull()
		.references(() => couples.id),
	createdBy: uuid('created_by')
		.notNull()
		.references(() => participants.id),
	title: text('title'),
	description: text('description'),
	status: text('status').notNull().default('idea'),

	dateType: text('date_type').notNull(),
	dateTypeCustom: text('date_type_custom'),
	mood: text('mood').notNull(),
	budget: integer('budget').notNull(),
	budgetCurrency: text('budget_currency').notNull().default('EUR'),
	preferredDate: text('preferred_date').notNull(),
	preferredTimeSlot: text('preferred_time_slot').notNull(),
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

	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type DateRecord = typeof dates.$inferSelect;
export type NewDateRecord = typeof dates.$inferInsert;

// ─── Date Responses ─────────────────────────────────────────────────────────

export const dateResponses = pgTable('date_responses', {
	id: uuid('id').defaultRandom().primaryKey(),
	dateId: uuid('date_id')
		.notNull()
		.references(() => dates.id),
	participantId: uuid('participant_id')
		.notNull()
		.references(() => participants.id),
	answers: jsonb('answers'),
	notes: text('notes'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type DateResponseRecord = typeof dateResponses.$inferSelect;

// ─── Memories ───────────────────────────────────────────────────────────────

export const memories = pgTable('memories', {
	id: uuid('id').defaultRandom().primaryKey(),
	dateId: uuid('date_id')
		.notNull()
		.references(() => dates.id),
	rating: integer('rating'),
	notes: text('notes'),
	favoriteMoment: text('favorite_moment'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type MemoryRecord = typeof memories.$inferSelect;

// ─── Photos ─────────────────────────────────────────────────────────────────

export const photos = pgTable('photos', {
	id: uuid('id').defaultRandom().primaryKey(),
	memoryId: uuid('memory_id')
		.notNull()
		.references(() => memories.id),
	storageUrl: text('storage_url').notNull(),
	alt: text('alt'),
	uploadedAt: timestamp('uploaded_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type PhotoRecord = typeof photos.$inferSelect;

// ─── Couple Preferences ─────────────────────────────────────────────────────

export const couplePreferences = pgTable('couple_preferences', {
	id: uuid('id').defaultRandom().primaryKey(),
	coupleId: uuid('couple_id')
		.notNull()
		.references(() => couples.id),
	participantId: uuid('participant_id')
		.notNull()
		.references(() => participants.id),
	favoriteDateTypes: jsonb('favorite_date_types'),
	interests: jsonb('interests'),
	budgetPreference: text('budget_preference'),
	preferredActivities: jsonb('preferred_activities'),
	dislikes: jsonb('dislikes'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type CouplePreferenceRecord = typeof couplePreferences.$inferSelect;

// ─── App Settings ───────────────────────────────────────────────────────────

export const appSettings = pgTable('app_settings', {
	key: text('key').primaryKey(),
	value: text('value').notNull(),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type AppSettingRecord = typeof appSettings.$inferSelect;

// ─── Logs ─────────────────────────────────────────────────────────────────

export const logs = pgTable('logs', {
	id: uuid('id').defaultRandom().primaryKey(),
	timestamp: timestamp('timestamp', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	level: text('level').notNull(),
	category: text('category').notNull(),
	event: text('event').notNull(),
	message: text('message'),
	userId: uuid('user_id'),
	spaceId: uuid('space_id'),
	requestId: text('request_id'),
	sessionId: text('session_id'),
	ip: text('ip'),
	userAgent: text('user_agent'),
	route: text('route'),
	method: text('method'),
	stackTrace: text('stack_trace'),
	metadata: jsonb('metadata'),
	source: text('source').notNull().default('server'),
	resolved: text('resolved').notNull().default('false'),
	resolvedBy: uuid('resolved_by'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type LogRecord = typeof logs.$inferSelect;
export type NewLogRecord = typeof logs.$inferInsert;

// ─── Admin Notifications ───────────────────────────────────────────────────

export const adminNotifications = pgTable('admin_notifications', {
	id: uuid('id').defaultRandom().primaryKey(),
	type: text('type').notNull(),
	logId: uuid('log_id'),
	title: text('title').notNull(),
	message: text('message').notNull(),
	severity: text('severity').notNull(),
	userId: uuid('user_id'),
	spaceId: uuid('space_id'),
	route: text('route'),
	read: text('read').notNull().default('false'),
	readAt: timestamp('read_at', { mode: 'date' }),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type AdminNotificationRecord = typeof adminNotifications.$inferSelect;
export type NewAdminNotificationRecord = typeof adminNotifications.$inferInsert;

// ─── Changelog Entries ──────────────────────────────────────────────────────

export const changelogEntries = pgTable('changelog_entries', {
	id: uuid('id').defaultRandom().primaryKey(),
	version: text('version').notNull(),
	slug: text('slug').notNull(),
	title: text('title').notNull(),
	shortDescription: text('short_description'),
	content: text('content'),
	category: text('category').notNull().default('feature'),
	icon: text('icon'),
	status: text('status').notNull().default('draft'),
	featured: boolean('featured').notNull().default(false),
	notifyUsers: boolean('notify_users').notNull().default(false),
	showPopup: boolean('show_popup').notNull().default(false),
	publishedAt: timestamp('published_at', { mode: 'date' }),
	createdBy: uuid('created_by'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type ChangelogEntryRecord = typeof changelogEntries.$inferSelect;
export type NewChangelogEntryRecord = typeof changelogEntries.$inferInsert;

// ─── Changelog Reads ────────────────────────────────────────────────────────

export const changelogReads = pgTable('changelog_reads', {
	id: uuid('id').defaultRandom().primaryKey(),
	participantId: uuid('participant_id')
		.notNull()
		.references(() => participants.id),
	changelogEntryId: uuid('changelog_entry_id')
		.notNull()
		.references(() => changelogEntries.id),
	readAt: timestamp('read_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type ChangelogReadRecord = typeof changelogReads.$inferSelect;
export type NewChangelogReadRecord = typeof changelogReads.$inferInsert;
