import { logger } from './logging/logger';

export interface DeviceInfo {
	ip: string;
	browser: string;
	os: string;
	city?: string;
	country?: string;
}

function parseBrowser(ua: string): string {
	if (/Edg\//.test(ua)) {
		const v = ua.match(/Edg\/([\d.]+)/);
		return `Edge${v ? ' ' + v[1] : ''}`;
	}
	if (/OPR\//.test(ua) || /Opera/.test(ua)) {
		const v = ua.match(/(?:OPR|Opera)\/([\d.]+)/);
		return `Opera${v ? ' ' + v[1] : ''}`;
	}
	if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) {
		const v = ua.match(/Chrome\/([\d.]+)/);
		return `Chrome${v ? ' ' + v[1] : ''}`;
	}
	if (/Firefox\//.test(ua)) {
		const v = ua.match(/Firefox\/([\d.]+)/);
		return `Firefox${v ? ' ' + v[1] : ''}`;
	}
	if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) {
		const v = ua.match(/Version\/([\d.]+)/);
		return `Safari${v ? ' ' + v[1] : ''}`;
	}
	return 'Unknown browser';
}

function parseOS(ua: string): string {
	if (/Windows NT 10/.test(ua)) return 'Windows 10';
	if (/Windows NT 11/.test(ua) || /Windows NT 10\.0.*\b10\.0\b/.test(ua)) return 'Windows 11';
	if (/Windows NT 6\.3/.test(ua)) return 'Windows 8.1';
	if (/Windows/.test(ua)) return 'Windows';
	if (/Mac OS X ([\d_]+)/.test(ua)) {
		const v = ua.match(/Mac OS X ([\d_]+)/)?.[1]?.replace(/_/g, '.');
		return `macOS${v ? ' ' + v : ''}`;
	}
	if (/Android ([\d.]+)/.test(ua)) {
		const v = ua.match(/Android ([\d.]+)/)?.[1];
		return `Android${v ? ' ' + v : ''}`;
	}
	if (/iPhone|iPad/.test(ua)) {
		const v = ua.match(/OS ([\d_]+)/)?.[1]?.replace(/_/g, '.');
		return `iOS${v ? ' ' + v : ''}`;
	}
	if (/Linux/.test(ua)) return 'Linux';
	if (/CrOS/.test(ua)) return 'Chrome OS';
	return 'Unknown OS';
}

async function lookupGeoLocation(ip: string): Promise<{ city?: string; country?: string }> {
	if (
		ip === 'unknown' ||
		ip === '127.0.0.1' ||
		ip === '::1' ||
		ip.startsWith('192.168.') ||
		ip.startsWith('10.')
	) {
		return {};
	}

	try {
		const controller = new AbortController();
		const timeout = setTimeout(() => controller.abort(), 2000);

		const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city`, {
			signal: controller.signal
		});
		clearTimeout(timeout);

		if (!res.ok) return {};

		const data = await res.json();
		if (data.status === 'success') {
			return {
				city: data.city || undefined,
				country: data.country || undefined
			};
		}
	} catch (e) {
		logger.warn({
			category: 'System',
			event: 'GeoIP lookup failed',
			metadata: { ip, error: String(e) }
		});
	}

	return {};
}

export async function getDeviceInfo(ip: string, userAgent: string): Promise<DeviceInfo> {
	const [geo, browser, os] = await Promise.all([
		lookupGeoLocation(ip),
		Promise.resolve(parseBrowser(userAgent)),
		Promise.resolve(parseOS(userAgent))
	]);

	return {
		ip,
		browser,
		os,
		...geo
	};
}
