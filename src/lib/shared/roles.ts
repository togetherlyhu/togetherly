export type ParticipantRole = 'admin' | 'owner' | 'partner';

export const ROLES: Record<ParticipantRole, { label: string; isStaff: boolean }> = {
	admin: { label: 'Admin', isStaff: true },
	owner: { label: 'Tag', isStaff: false },
	partner: { label: 'Tag', isStaff: false }
};

export function getRoleLabel(role: string): string {
	return ROLES[role as ParticipantRole]?.label ?? role;
}

export function isStaffRole(role: string): boolean {
	return ROLES[role as ParticipantRole]?.isStaff ?? false;
}
