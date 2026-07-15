export interface DateStatusConfig {
	label: string;
	dotColor: string;
	badgeColor: string;
}

export const DATE_STATUS: Record<string, DateStatusConfig> = {
	idea: {
		label: 'Ötlet',
		dotColor: 'bg-purple-500',
		badgeColor: 'bg-purple-100 text-purple-700'
	},
	planned: {
		label: 'Tervezve',
		dotColor: 'bg-blue-500',
		badgeColor: 'bg-blue-100 text-blue-700'
	},
	completed: {
		label: 'Megvalósítva',
		dotColor: 'bg-green-500',
		badgeColor: 'bg-green-100 text-green-700'
	},
	cancelled: {
		label: 'Lemondva',
		dotColor: 'bg-red-500',
		badgeColor: 'bg-red-100 text-red-700'
	}
};

export function getDateStatus(status: string): DateStatusConfig {
	return DATE_STATUS[status] ?? DATE_STATUS.idea;
}
