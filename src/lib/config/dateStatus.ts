export interface DateStatusConfig {
	label: string;
	dotColor: string;
	badgeColor: string;
}

export const DATE_STATUS: Record<string, DateStatusConfig> = {
	idea: {
		label: 'Ötlet',
		dotColor: 'bg-status-idea',
		badgeColor: 'bg-status-idea-muted text-status-idea'
	},
	planned: {
		label: 'Tervezve',
		dotColor: 'bg-status-planned',
		badgeColor: 'bg-status-planned-muted text-status-planned'
	},
	completed: {
		label: 'Megvalósítva',
		dotColor: 'bg-status-completed',
		badgeColor: 'bg-status-completed-muted text-status-completed'
	},
	cancelled: {
		label: 'Lemondva',
		dotColor: 'bg-status-cancelled',
		badgeColor: 'bg-status-cancelled-muted text-status-cancelled'
	}
};

export function getDateStatus(status: string): DateStatusConfig {
	return DATE_STATUS[status] ?? DATE_STATUS.idea;
}
