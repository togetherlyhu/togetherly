import { validateSession, SESSION_COOKIE_NAME } from '$lib/server/services/auth';
import { queryLogs } from '$lib/server/services/logging/queries';
import { getAdminPermissions, hasPermission } from '$lib/server/services/admin';
import ExcelJS from 'exceljs';
import type { RequestHandler } from '@sveltejs/kit';
import { logger } from '$lib/server/services/logging/logger';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const sessionToken = cookies.get(SESSION_COOKIE_NAME);
	if (!sessionToken) return new Response('Unauthorized', { status: 401 });

	const result = await validateSession(sessionToken);
	if (!result || result.participant.role !== 'admin') {
		return new Response('Forbidden', { status: 403 });
	}

	const permissions = await getAdminPermissions(result.participant.id, result.participant.role);
	if (!hasPermission(permissions, 'audit.view')) {
		return new Response('Forbidden', { status: 403 });
	}

	const logs = await queryLogs({
		level: url.searchParams.get('level') ?? undefined,
		category: url.searchParams.get('category') ?? undefined,
		source: url.searchParams.get('source') ?? undefined,
		userId: url.searchParams.get('userId') ?? undefined,
		spaceId: url.searchParams.get('spaceId') ?? undefined,
		resolved: url.searchParams.get('resolved') ?? undefined,
		route: url.searchParams.get('route') ?? undefined,
		search: url.searchParams.get('search') ?? undefined,
		limit: 1000
	});

	const workbook = new ExcelJS.Workbook();
	workbook.creator = 'Togetherly';
	workbook.subject = 'Admin audit logs';
	workbook.created = new Date();

	const worksheet = workbook.addWorksheet('Naplók', {
		views: [{ state: 'frozen', xSplit: 6, ySplit: 1 }]
	});
	worksheet.columns = [
		{ header: 'ID', key: 'id', width: 36 },
		{ header: 'Időpont', key: 'timestamp', width: 22 },
		{ header: 'Szint', key: 'level', width: 13 },
		{ header: 'Kategória', key: 'category', width: 18 },
		{ header: 'Forrás', key: 'source', width: 12 },
		{ header: 'Esemény', key: 'event', width: 36 },
		{ header: 'Üzenet', key: 'message', width: 54 },
		{ header: 'Felhasználó ID', key: 'userId', width: 36 },
		{ header: 'Felhasználó', key: 'userName', width: 20 },
		{ header: 'Email', key: 'userEmail', width: 32 },
		{ header: 'Tér ID', key: 'spaceId', width: 36 },
		{ header: 'Tér neve', key: 'spaceName', width: 24 },
		{ header: 'Kérés ID', key: 'requestId', width: 36 },
		{ header: 'Munkamenet ID', key: 'sessionId', width: 36 },
		{ header: 'IP-cím', key: 'ip', width: 18 },
		{ header: 'Böngésző', key: 'userAgent', width: 42 },
		{ header: 'Útvonal', key: 'route', width: 38 },
		{ header: 'Metódus', key: 'method', width: 12 },
		{ header: 'Veremnyom', key: 'stackTrace', width: 64 },
		{ header: 'Metaadatok', key: 'metadata', width: 60 },
		{ header: 'Megoldva', key: 'resolved', width: 13 },
		{ header: 'Megoldotta', key: 'resolvedBy', width: 36 }
	];
	worksheet.autoFilter = `A1:V1`;
	worksheet.getColumn('timestamp').numFmt = 'yyyy-mm-dd hh:mm:ss';
	worksheet.addRows(
		logs.logs.map((log) => ({
			id: log.id,
			timestamp: log.timestamp,
			level: log.level,
			category: log.category,
			source: log.source,
			event: log.event,
			message: log.message,
			userId: log.userId,
			userName: log.userName,
			userEmail: log.userEmail,
			spaceId: log.spaceId,
			spaceName: log.spaceName,
			requestId: log.requestId,
			sessionId: log.sessionId,
			ip: log.ip,
			userAgent: log.userAgent,
			route: log.route,
			method: log.method,
			stackTrace: log.stackTrace,
			metadata: log.metadata ? JSON.stringify(log.metadata, null, 2) : null,
			resolved: log.resolved,
			resolvedBy: log.resolvedBy
		}))
	);

	const header = worksheet.getRow(1);
	header.height = 30;
	header.eachCell((cell) => {
		cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF30243D' } };
		cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
		cell.alignment = { vertical: 'middle', wrapText: true };
		cell.border = { bottom: { style: 'medium', color: { argb: 'FFE8749E' } } };
	});

	const levelColors: Record<string, { fill: string; font: string }> = {
		INFO: { fill: 'FFEAF3FF', font: 'FF205FA6' },
		SUCCESS: { fill: 'FFE7F5EB', font: 'FF237A3B' },
		WARNING: { fill: 'FFFFF3CD', font: 'FF8A5A00' },
		ERROR: { fill: 'FFFDEBEC', font: 'FFB42318' },
		CRITICAL: { fill: 'FF761F1F', font: 'FFFFFFFF' },
		AUDIT: { fill: 'FFF0EAF8', font: 'FF6842A0' }
	};

	logs.logs.forEach((log, index) => {
		const row = worksheet.getRow(index + 2);
		row.eachCell({ includeEmpty: true }, (cell) => {
			cell.alignment = { vertical: 'top', wrapText: true };
			cell.border = { bottom: { style: 'hair', color: { argb: 'FFE6E2EA' } } };
			if (index % 2 === 1) {
				cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8F6FA' } };
			}
		});

		const levelColor = levelColors[log.level];
		if (levelColor) {
			const levelCell = row.getCell(3);
			levelCell.fill = {
				type: 'pattern',
				pattern: 'solid',
				fgColor: { argb: levelColor.fill }
			};
			levelCell.font = { bold: true, color: { argb: levelColor.font } };
		}
	});

	const buffer = await workbook.xlsx.writeBuffer();
	const generatedAt = new Date();
	const exportTimestamp = generatedAt.toISOString().replace(/[:.]/g, '-');
	const filename = `togetherly-audit-logs-${exportTimestamp}.xlsx`;
	logger.audit({
		category: 'Admin',
		event: 'Admin logs export generated',
		message: `Generated XLSX export containing ${logs.logs.length} log entries`,
		userId: result.participant.id,
		route: '/api/admin/logs/export',
		method: 'GET',
		metadata: {
			format: 'xlsx',
			filename,
			rowCount: logs.logs.length,
			generatedAt: generatedAt.toISOString()
		}
	});

	return new Response(new Uint8Array(buffer), {
		headers: {
			'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition': `attachment; filename="${filename}"`
		}
	});
};
