// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { ParticipantRecord, CoupleRecord } from '$lib/server/db/schema';

declare global {
	namespace App {
		interface Error {
			message: string;
		}
		interface Locals {
			participant: ParticipantRecord | null;
			couple: CoupleRecord | null;
			isAdmin: boolean;
			adminPermissions: string[];
			requestId: string;
			ip: string;
			userAgent: string;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
