import { createHash, randomBytes } from 'node:crypto';
import { db, pool } from '$lib/server/db';
import { participants, verificationCodes, sessions } from '$lib/server/db/schema';
import { eq, and, gt, isNull } from 'drizzle-orm';
import { logger } from './logging/logger';

// ─── Hashing ────────────────────────────────────────────────────────────────

export function hashValue(value: string): string {
	return createHash('sha256').update(value).digest('hex');
}

// ─── Verification Codes ─────────────────────────────────────────────────────

const CODE_LENGTH = 6;
const CODE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export function generateVerificationCode(): string {
	const bytes = randomBytes(3);
	const num = parseInt(bytes.toString('hex'), 16) % 1000000;
	return String(num).padStart(CODE_LENGTH, '0');
}

export async function createVerificationCode(
	participantId: string | null,
	email?: string
): Promise<string> {
	const code = generateVerificationCode();
	const codeHash = hashValue(code);
	const expiresAt = new Date(Date.now() + CODE_EXPIRY_MS);

	await db.insert(verificationCodes).values({
		participantId,
		pendingEmail: email ?? null,
		codeHash,
		expiresAt
	});

	logger.info({
		category: 'Authentication',
		event: 'Verification code created',
		metadata: { participantId: participantId ?? undefined, email: email ?? undefined }
	});
	return code;
}

export async function verifyCode(
	participantId: string | null,
	code: string,
	pendingEmail?: string
): Promise<{ success: boolean; participantId?: string }> {
	const codeHash = hashValue(code);
	const now = new Date();

	const idCondition = participantId
		? eq(verificationCodes.participantId, participantId)
		: eq(verificationCodes.pendingEmail, pendingEmail ?? '');

	const [record] = await db
		.select()
		.from(verificationCodes)
		.where(
			and(
				idCondition,
				eq(verificationCodes.codeHash, codeHash),
				isNull(verificationCodes.usedAt),
				gt(verificationCodes.expiresAt, now)
			)
		)
		.limit(1);

	if (!record) {
		logger.info({
			category: 'Authentication',
			event: 'Failed verification attempt',
			metadata: { participantId: participantId ?? 'unknown' }
		});
		return { success: false };
	}

	const resolvedParticipantId = record.participantId;

	if (!resolvedParticipantId && record.pendingEmail) {
		const email = record.pendingEmail.toLowerCase().trim();

		let [existing] = await db
			.select({ id: participants.id })
			.from(participants)
			.where(eq(participants.email, email))
			.limit(1);

		if (!existing) {
			const { getSetting } = await import('$lib/server/config/settings');
			const { isAdminEmail } = await import('./admin');
			const paused = await getSetting('registrationPaused').catch(() => false);
			if (paused && !isAdminEmail(email)) {
				logger.info({
					category: 'Authentication',
					event: 'Registration blocked (paused)',
					metadata: { email }
				});
				return { success: false };
			}

			[existing] = await db
				.insert(participants)
				.values({
					name: '',
					email,
					role: 'owner'
				})
				.returning({ id: participants.id });

			logger.info({
				category: 'Authentication',
				event: 'Participant created on verification',
				metadata: { email }
			});
		}

		await db
			.update(verificationCodes)
			.set({ participantId: existing.id })
			.where(eq(verificationCodes.id, record.id));

		await db
			.update(verificationCodes)
			.set({ usedAt: now })
			.where(eq(verificationCodes.id, record.id));

		await db.update(participants).set({ verifiedAt: now }).where(eq(participants.id, existing.id));

		logger.info({
			category: 'Authentication',
			event: 'Participant verified (deferred)',
			metadata: { participantId: existing.id }
		});
		return { success: true, participantId: existing.id };
	}

	if (!resolvedParticipantId) {
		return { success: false };
	}

	// Mark code as used
	await db
		.update(verificationCodes)
		.set({ usedAt: now })
		.where(eq(verificationCodes.id, record.id));

	// Mark participant as verified
	await db
		.update(participants)
		.set({ verifiedAt: now })
		.where(eq(participants.id, resolvedParticipantId));

	logger.info({
		category: 'Authentication',
		event: 'Participant verified',
		metadata: { participantId: resolvedParticipantId }
	});
	return { success: true, participantId: resolvedParticipantId };
}

export async function findVerificationCodeByEmail(email: string) {
	const [record] = await db
		.select()
		.from(verificationCodes)
		.where(
			and(
				eq(verificationCodes.pendingEmail, email.toLowerCase().trim()),
				isNull(verificationCodes.usedAt),
				gt(verificationCodes.expiresAt, new Date())
			)
		)
		.orderBy(verificationCodes.createdAt)
		.limit(1);

	return record ?? null;
}

// ─── Sessions ───────────────────────────────────────────────────────────────

const SESSION_TOKEN_BYTES = 32;
const SESSION_EXPIRY_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const SESSION_COOKIE_NAME = 'togetherly_session';

export async function createSession(
	participantId: string,
	ipAddress?: string,
	userAgent?: string
): Promise<string> {
	const token = randomBytes(SESSION_TOKEN_BYTES).toString('hex');
	const tokenHash = hashValue(token);
	const expiresAt = new Date(Date.now() + SESSION_EXPIRY_MS);

	await db.insert(sessions).values({
		participantId,
		tokenHash,
		expiresAt,
		ipAddress: ipAddress ?? null,
		userAgent: userAgent ?? null
	});

	logger.info({
		category: 'Authentication',
		event: 'Session created',
		metadata: { participantId }
	});
	return token;
}

export async function validateSession(token: string) {
	const tokenHash = hashValue(token);
	const now = new Date();

	let result: { rows: { id: string; participant_id: string; expires_at: Date }[] };

	try {
		result = await pool.query(
			'SELECT id, participant_id, expires_at FROM sessions WHERE token_hash = $1 AND expires_at > $2 LIMIT 1',
			[tokenHash, now]
		);
	} catch (err) {
		logger.warn({ category: 'Authentication', event: 'Session query retry', error: err });
		result = await pool.query(
			'SELECT id, participant_id, expires_at FROM sessions WHERE token_hash = $1 AND expires_at > $2 LIMIT 1',
			[tokenHash, now]
		);
	}

	const session = result.rows[0];
	if (!session) return null;

	const [participant] = await db
		.select()
		.from(participants)
		.where(eq(participants.id, session.participant_id))
		.limit(1);

	if (!participant) return null;

	return {
		sessionId: session.id,
		participant
	};
}

export async function destroySession(token: string): Promise<void> {
	const tokenHash = hashValue(token);
	await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

// ─── Participant Lookup ─────────────────────────────────────────────────────

export async function findParticipantByEmail(email: string) {
	const [participant] = await db
		.select()
		.from(participants)
		.where(eq(participants.email, email.toLowerCase().trim()))
		.limit(1);

	return participant ?? null;
}

export async function createParticipant(
	name: string,
	email: string,
	role: string,
	coupleId?: string
) {
	const [participant] = await db
		.insert(participants)
		.values({
			name,
			email: email.toLowerCase().trim(),
			role,
			coupleId: coupleId ?? null
		})
		.returning();

	return participant;
}
