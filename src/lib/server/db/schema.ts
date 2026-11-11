import {
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
	jsonb,
	boolean,
	bigint,
	real,
	primaryKey,
	uniqueIndex
} from 'drizzle-orm/pg-core';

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
	fileId: uuid('file_id').references(() => files.id),
	sortOrder: integer('sort_order').default(0),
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

// ─── Files ─────────────────────────────────────────────────────────────────

export const files = pgTable('files', {
	id: uuid('id').defaultRandom().primaryKey(),
	coupleId: uuid('couple_id')
		.notNull()
		.references(() => couples.id),
	uploaderId: uuid('uploader_id')
		.notNull()
		.references(() => participants.id),

	// Entity associations
	memoryId: uuid('memory_id').references(() => memories.id),
	dateId: uuid('date_id').references(() => dates.id),
	avatarOf: uuid('avatar_of').references(() => participants.id),
	entityType: text('entity_type').notNull().default(''),

	// File metadata
	originalName: text('original_name').notNull(),
	storedKey: text('stored_key').notNull(),
	bucket: text('bucket').notNull(),
	extension: text('extension').notNull(),
	mimeType: text('mime_type').notNull(),
	fileSize: integer('file_size').notNull(),

	// Media metadata
	width: integer('width'),
	height: integer('height'),
	aspectRatio: real('aspect_ratio'),
	duration: real('duration'),

	// Upload status
	uploadStatus: text('upload_status').notNull().default('pending'),
	uploadCompletedAt: timestamp('upload_completed_at', { mode: 'date' }),

	// Processing
	processingStatus: text('processing_status').notNull().default('pending'),
	processingError: text('processing_error'),
	processedKeys: jsonb('processed_keys'),

	// Storage metadata
	etag: text('etag'),
	versionId: text('version_id'),
	storageProvider: text('storage_provider').notNull().default('r2'),

	// Checksum
	checksum: text('checksum'),

	// Trash / soft delete
	deletedAt: timestamp('deleted_at', { mode: 'date' }),
	deletedBy: uuid('deleted_by').references(() => participants.id),
	trashExpiresAt: timestamp('trash_expires_at', { mode: 'date' }),

	// Visibility
	visibility: text('visibility').notNull().default('private'),

	// Access tracking
	downloadCount: integer('download_count').notNull().default(0),
	lastAccessedAt: timestamp('last_accessed_at', { mode: 'date' }),

	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type FileRecord = typeof files.$inferSelect;
export type NewFileRecord = typeof files.$inferInsert;

// ─── Upload Sessions ───────────────────────────────────────────────────────

export const uploadSessions = pgTable('upload_sessions', {
	id: uuid('id').defaultRandom().primaryKey(),
	fileId: uuid('file_id')
		.notNull()
		.references(() => files.id, { onDelete: 'cascade' }),
	coupleId: uuid('couple_id')
		.notNull()
		.references(() => couples.id),

	// R2 multipart upload state
	r2UploadId: text('r2_upload_id').notNull(),
	bucket: text('bucket').notNull(),
	key: text('key').notNull(),

	// Progress tracking
	status: text('status').notNull().default('active'),
	partCount: integer('part_count').notNull().default(0),
	uploadedBytes: bigint('uploaded_bytes', { mode: 'number' }).notNull().default(0),
	totalBytes: bigint('total_bytes', { mode: 'number' }).notNull(),
	parts: jsonb('parts').default('[]'),

	// Expiration
	expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),

	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type UploadSessionRecord = typeof uploadSessions.$inferSelect;
export type NewUploadSessionRecord = typeof uploadSessions.$inferInsert;

// ─── Admin Roles & Permissions ───────────────────────────────────────────────

export const adminRoles = pgTable('admin_roles', {
	id: uuid('id').defaultRandom().primaryKey(),
	name: text('name').notNull().unique(),
	permissions: jsonb('permissions').notNull().default('[]'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date()),
	updatedAt: timestamp('updated_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type AdminRoleRecord = typeof adminRoles.$inferSelect;
export type NewAdminRoleRecord = typeof adminRoles.$inferInsert;

export const participantAdminRoles = pgTable(
	'participant_admin_roles',
	{
		participantId: uuid('participant_id')
			.notNull()
			.references(() => participants.id, { onDelete: 'cascade' }),
		roleId: uuid('role_id')
			.notNull()
			.references(() => adminRoles.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => ({
		pk: primaryKey({ columns: [table.participantId, table.roleId] })
	})
);

export type ParticipantAdminRoleRecord = typeof participantAdminRoles.$inferSelect;
export type NewParticipantAdminRoleRecord = typeof participantAdminRoles.$inferInsert;

// ─── Stripe Customers ───────────────────────────────────────────────────────
export const stripeCustomers = pgTable(
	'stripe_customers',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		participantId: uuid('participant_id')
			.notNull()
			.references(() => participants.id, { onDelete: 'cascade' }),
		coupleId: uuid('couple_id')
			.notNull()
			.references(() => couples.id, { onDelete: 'cascade' }),
		stripeCustomerId: text('stripe_customer_id').notNull(),
		createdAt: timestamp('created_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: timestamp('updated_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => ({
		stripeCustomerUq: uniqueIndex('stripe_customers_stripe_customer_uq').on(table.stripeCustomerId),
		participantUq: uniqueIndex('stripe_customers_participant_uq').on(table.participantId)
	})
);

export type StripeCustomerRecord = typeof stripeCustomers.$inferSelect;
export type NewStripeCustomerRecord = typeof stripeCustomers.$inferInsert;

// ─── Subscriptions ──────────────────────────────────────────────────────────
export const subscriptions = pgTable(
	'subscriptions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		coupleId: uuid('couple_id')
			.notNull()
			.references(() => couples.id, { onDelete: 'cascade' }),
		billingOwnerParticipantId: uuid('billing_owner_participant_id')
			.notNull()
			.references(() => participants.id),
		stripeCustomerId: text('stripe_customer_id').notNull(),
		stripeSubscriptionId: text('stripe_subscription_id').notNull(),
		stripePriceId: text('stripe_price_id').notNull(),
		plan: text('plan').notNull(),
		status: text('status').notNull(),
		currentPeriodStart: timestamp('current_period_start', { mode: 'date' }),
		currentPeriodEnd: timestamp('current_period_end', { mode: 'date' }),
		cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
		canceledAt: timestamp('canceled_at', { mode: 'date' }),
		createdAt: timestamp('created_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: timestamp('updated_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => ({
		stripeSubscriptionUq: uniqueIndex('subscriptions_stripe_subscription_uq').on(table.stripeSubscriptionId)
	})
);

export type SubscriptionRecord = typeof subscriptions.$inferSelect;
export type NewSubscriptionRecord = typeof subscriptions.$inferInsert;

// ─── Stripe Events ──────────────────────────────────────────────────────────
export const stripeEvents = pgTable(
	'stripe_events',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		stripeEventId: text('stripe_event_id').notNull(),
		eventType: text('event_type').notNull(),
		processingStatus: text('processing_status').notNull().default('pending'),
		payload: jsonb('payload'),
		errorMessage: text('error_message'),
		processedAt: timestamp('processed_at', { mode: 'date' }),
		createdAt: timestamp('created_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => ({
		stripeEventUq: uniqueIndex('stripe_events_stripe_event_uq').on(table.stripeEventId)
	})
);

export type StripeEventRecord = typeof stripeEvents.$inferSelect;
export type NewStripeEventRecord = typeof stripeEvents.$inferInsert;

// ─── Subscription History ───────────────────────────────────────────────────
export const subscriptionHistory = pgTable('subscription_history', {
	id: uuid('id').defaultRandom().primaryKey(),
	subscriptionId: uuid('subscription_id').references(() => subscriptions.id, { onDelete: 'set null' }),
	coupleId: uuid('couple_id').references(() => couples.id, { onDelete: 'set null' }),
	eventType: text('event_type').notNull(),
	previousStatus: text('previous_status'),
	newStatus: text('new_status'),
	metadata: jsonb('metadata'),
	createdAt: timestamp('created_at', { mode: 'date' })
		.notNull()
		.$defaultFn(() => new Date())
});

export type SubscriptionHistoryRecord = typeof subscriptionHistory.$inferSelect;
export type NewSubscriptionHistoryRecord = typeof subscriptionHistory.$inferInsert;

// ─── Couple Entitlements ────────────────────────────────────────────────────
export const coupleEntitlements = pgTable(
	'couple_entitlements',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		coupleId: uuid('couple_id')
			.notNull()
			.references(() => couples.id, { onDelete: 'cascade' }),
		entitlementType: text('entitlement_type').notNull(),
		active: boolean('active').notNull().default(false),
		sourceSubscriptionId: uuid('source_subscription_id').references(() => subscriptions.id, {
			onDelete: 'set null'
		}),
		validFrom: timestamp('valid_from', { mode: 'date' }),
		validUntil: timestamp('valid_until', { mode: 'date' }),
		createdAt: timestamp('created_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date()),
		updatedAt: timestamp('updated_at', { mode: 'date' })
			.notNull()
			.$defaultFn(() => new Date())
	},
	(table) => ({
		coupleEntitlementUq: uniqueIndex('couple_entitlements_couple_type_uq').on(
			table.coupleId,
			table.entitlementType
		)
	})
);

export type CoupleEntitlementRecord = typeof coupleEntitlements.$inferSelect;
export type NewCoupleEntitlementRecord = typeof coupleEntitlements.$inferInsert;
