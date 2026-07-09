/**
 * Minimal class-name combinator (a tiny, dependency-free stand-in for
 * `clsx`). Falsy values are skipped, so it's safe to pass ternaries/booleans.
 */
export type ClassValue = string | number | false | null | undefined;

export function cn(...values: ClassValue[]): string {
	return values.filter(Boolean).join(' ');
}
