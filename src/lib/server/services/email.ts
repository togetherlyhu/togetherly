import nodemailer from 'nodemailer';
import type { DatePlanInput } from '$lib/types/datePlan';
import { config } from '../config/env';
import { generateGoogleCalendarUrl } from './calendar';
import { formatBudget } from '$lib/utils/currency';
import { logger } from './logging/logger';
import type { DeviceInfo } from './deviceInfo';
import {
	DATE_TYPE_OPTIONS,
	MOOD_OPTIONS,
	FOOD_OPTIONS,
	TIME_SLOT_OPTIONS,
	DRESS_CODE_OPTIONS,
	findOptionLabel
} from '$lib/data/questions';

// ─── Design tokens (mirror of src/lib/styles/theme.css) ─────────────────────

const T = {
	blush50: '#fff7fa',
	blush100: '#ffe4ec',
	blush300: '#f8c8dc',
	blush500: '#e8749e',
	rosegold500: '#b76e79',
	ink900: '#2b2230',
	ink600: '#6e6570',
	ink400: '#9c939c',
	white: '#ffffff'
} as const;

/** serif stack matching --font-serif */
const SERIF = "'Lora', Georgia, 'Times New Roman', serif";
/** sans stack matching --font-sans */
const SANS = "'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";

// ─── Shared wrappers ─────────────────────────────────────────────────────────

function wrap(
	headerTitle: string,
	bodyContent: string,
	footerHtml = `Szeretettel ♥ &mdash; <a href="${config.app.baseUrl}" style="color:${T.blush500};text-decoration:none;">Togetherly</a>`
): string {
	return `<!DOCTYPE html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:${T.blush50};font-family:${SANS};-webkit-font-smoothing:antialiased;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:${T.blush50};padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
  <tr><td style="border:1px solid ${T.blush100};border-radius:16px;overflow:hidden;">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="background:linear-gradient(135deg,${T.blush500},${T.rosegold500});padding:40px 32px;text-align:center;">
        <img src="${config.app.baseUrl}/togetherly_transparent.png" alt="Togetherly" width="56" height="56" style="display:block;margin:0 auto 12px;border-radius:12px;" />
        <h1 style="margin:0;font-size:28px;color:${T.white};font-weight:normal;font-family:${SERIF};">${headerTitle}</h1>
      </td></tr>
      ${bodyContent}
    </table>
  </td></tr>
  <tr><td style="padding:24px 32px;text-align:center;">
    <p style="margin:0;font-size:12px;color:${T.ink400};font-family:${SANS};">${footerHtml}</p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function card(content: string, opts?: { padding?: string; textAlign?: string }): string {
	const p = opts?.padding ?? '32px';
	const ta = opts?.textAlign ?? 'left';
	return `<tr><td style="background:${T.white};padding:${p};text-align:${ta};">${content}</td></tr>`;
}

function statBox(label: string, value: string): string {
	return `<td width="50%" style="padding:6px;">
<div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:12px;padding:16px;">
<p style="margin:0;font-size:11px;color:${T.rosegold500};letter-spacing:1px;text-transform:uppercase;font-family:${SANS};">${label}</p>
<p style="margin:6px 0 0;font-size:15px;color:${T.ink900};font-family:${SERIF};">${value}</p>
</div></td>`;
}

function primaryButton(href: string, label: string): string {
	return `<a href="${href}" target="_blank" style="display:inline-block;background:linear-gradient(135deg,${T.blush500},${T.rosegold500});color:${T.white};text-decoration:none;font-size:15px;font-family:${SERIF};padding:14px 32px;border-radius:12px;font-weight:bold;">${label}</a>`;
}

function secondaryButton(href: string, label: string): string {
	return `<a href="${href}" target="_blank" style="display:inline-block;background:${T.white};color:${T.blush500};text-decoration:none;font-size:15px;font-family:${SERIF};padding:14px 32px;border-radius:12px;border:2px solid ${T.blush500};font-weight:bold;">${label}</a>`;
}

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (character) => {
		switch (character) {
			case '&':
				return '&amp;';
			case '<':
				return '&lt;';
			case '>':
				return '&gt;';
			case '"':
				return '&quot;';
			default:
				return '&#39;';
		}
	});
}

// ─── Transport ──────────────────────────────────────────────────────────────

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
	if (transporter) return transporter;

	transporter = nodemailer.createTransport({
		host: config.smtp.host,
		port: config.smtp.port,
		secure: config.smtp.secure,
		...(config.smtp.user && config.smtp.pass
			? { auth: { user: config.smtp.user, pass: config.smtp.pass } }
			: {})
	});

	return transporter;
}

export async function sendTestEmail(
	recipientEmail: string
): Promise<{ messageId: string; smtpResponse: string }> {
	const text =
		'Ez a Togetherly rendszerállapot oldaláról küldött teszt email. Az emailküldés sikeresen működik.';
	const html = wrap(
		'Emailküldés tesztje',
		card(
			`<p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:${T.ink600};font-family:${SANS};">
  Ez az üzenet a Togetherly rendszerállapot oldaláról érkezett.
</p>
<div style="background:#effaf1;border:1px solid #b9e2c0;border-radius:12px;padding:18px 20px;text-align:center;margin-bottom:22px;">
  <p style="margin:0;color:#347b42;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;font-family:${SANS};">Emailküldés működik</p>
  <p style="margin:8px 0 0;color:#244b2c;font-size:15px;line-height:1.5;font-family:${SANS};">A tesztüzenet sikeresen megérkezett. Az email szolgáltatás elérhető.</p>
</div>
<p style="margin:0;font-size:13px;line-height:1.6;color:${T.ink400};font-family:${SANS};">
  Ezt az automatikus tesztüzenetet az adminisztrációs felületről indítottad.
</p>`,
			{ padding: '36px 32px' }
		)
	);

	const result = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly — Emailküldés tesztje',
		text,
		html
	});

	return { messageId: result.messageId, smtpResponse: result.response };
}

// ─── Verification Code Email ────────────────────────────────────────────────

function deviceInfoBlock(info: DeviceInfo): string {
	const locationParts = [info.city, info.country].filter(Boolean);
	const location = locationParts.length > 0 ? locationParts.join(', ') : null;

	return `
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:12px;padding:16px 20px;margin-bottom:24px;">
      <p style="margin:0 0 10px;font-size:12px;color:${T.rosegold500};letter-spacing:1px;text-transform:uppercase;font-family:${SANS};">
        Eszköz információ
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;color:${T.ink600};font-family:${SANS};">
        <tr>
          <td style="padding:3px 0;width:24px;vertical-align:top;">IP:</td>
          <td style="padding:3px 0;">${info.ip}</td>
        </tr>
        <tr>
          <td style="padding:3px 0;vertical-align:top;">Eszköz:</td>
          <td style="padding:3px 0;">${info.browser} &middot; ${info.os}</td>
        </tr>
        ${location ? `<tr><td style="padding:3px 0;vertical-align:top;">Hely:</td><td style="padding:3px 0;">${location}</td></tr>` : ''}
      </table>
    </div>
  `;
}

export function buildVerificationEmailHtml(code: string, deviceInfo?: DeviceInfo): string {
	const deviceBlock = deviceInfo ? deviceInfoBlock(deviceInfo) : '';

	const content = card(
		`
    <p style="margin:0 0 24px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Írd be ezt a kódot a bejelentkezéshez:
    </p>
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:14px;padding:28px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-size:38px;font-weight:bold;letter-spacing:10px;color:${T.ink900};font-family:monospace;">${code}</p>
    </div>
    ${deviceBlock}
    <p style="margin:0 0 8px;font-size:13px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Ez a kód 10 percig érvényes.
    </p>
    <p style="margin:0;font-size:13px;color:${T.ink400};font-family:${SANS};text-align:center;">
      Ha nem kérted ezt az emailt, nyugodtan figyelmen kívül hagyhatod.
    </p>
  `,
		{ textAlign: 'center' }
	);

	return wrap('Bejelentkezési kód', content);
}

export function buildVerificationEmailText(code: string, deviceInfo?: DeviceInfo): string {
	const lines = [`Togetherly — Bejelentkezési kód`, ``, `A kódod: ${code}`, ``];

	if (deviceInfo) {
		lines.push(`Eszköz információ:`);
		lines.push(`  IP: ${deviceInfo.ip}`);
		lines.push(`  Eszköz: ${deviceInfo.browser} / ${deviceInfo.os}`);
		const locationParts = [deviceInfo.city, deviceInfo.country].filter(Boolean);
		if (locationParts.length > 0) {
			lines.push(`  Hely: ${locationParts.join(', ')}`);
		}
		lines.push(``);
	}

	lines.push(
		`Ez a kód 10 percig érvényes.`,
		`Ha nem kérted ezt az emailt, nyugodtan figyelmen kívül hagyhatod.`,
		``,
		`— Togetherly (${config.app.baseUrl})`
	);

	return lines.join('\n');
}

export async function sendVerificationEmail(
	recipientEmail: string,
	code: string,
	deviceInfo?: DeviceInfo
): Promise<void> {
	const html = buildVerificationEmailHtml(code, deviceInfo);
	const text = buildVerificationEmailText(code, deviceInfo);

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: `[${code}] Togetherly — Bejelentkezési kód`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Verification email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

// ─── Invitation Email ───────────────────────────────────────────────────────

function buildInvitationEmailHtml(partnerName: string, ownerName: string): string {
	const content = card(
		`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${partnerName}!
    </p>
    <p style="margin:0 0 24px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      <strong style="color:${T.ink900};">${ownerName}</strong> meghívott téged a Togetherly-re &mdash; egy közös térbe, ahol tervezhetitek a randikat és megőrizhetitek az emlékeket.
    </p>
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:14px;padding:24px;margin-bottom:28px;text-align:center;">
      <p style="margin:0;font-size:15px;color:${T.ink600};font-family:${SANS};">
        Kattints az alábbi gombra, add meg az email címed, és máris kezdetét veheti a közös tervezés.
      </p>
    </div>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/auth`, 'Csatlakozom ♥')}
    </div>
  `,
		{ textAlign: 'center' }
	);

	return wrap('Meghívás ♥', content);
}

function buildInvitationEmailText(partnerName: string, ownerName: string): string {
	return [
		`Togetherly — Meghívás ♥`,
		``,
		`Szia ${partnerName}!`,
		``,
		`${ownerName} meghívott téged a Togetherly-re.`,
		`Egy közös tér, ahol tervezhetitek a randikat és megőrizhetitek az emlékeket.`,
		``,
		`Csatlakozás: ${config.app.baseUrl}/auth`,
		``,
		`— Togetherly (${config.app.baseUrl})`
	].join('\n');
}

export async function sendInvitationEmail(
	recipientEmail: string,
	partnerName: string,
	ownerName: string,
	_code: string
): Promise<void> {
	const html = buildInvitationEmailHtml(partnerName, ownerName);
	const text = buildInvitationEmailText(partnerName, ownerName);

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: `${ownerName} meghívott a Togetherly-re ♥`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Invitation email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

// ─── Date Plan Email ────────────────────────────────────────────────────────

function appleCalendarUrl(planId: string): string {
	return `${config.app.baseUrl}/api/calendar/${planId}`;
}

function resolveLabels(plan: DatePlanInput) {
	const dateTypeLabel =
		plan.dateType === 'custom'
			? (plan.dateTypeCustom ?? 'A te egyedi terved')
			: findOptionLabel(DATE_TYPE_OPTIONS, plan.dateType);
	const moodLabel = findOptionLabel(MOOD_OPTIONS, plan.mood);
	const timeLabel =
		plan.preferredTimeExact ?? findOptionLabel(TIME_SLOT_OPTIONS, plan.preferredTimeSlot);
	const foodLabel =
		plan.food === 'custom'
			? (plan.foodCustom ?? 'Amit te szeretnél')
			: findOptionLabel(FOOD_OPTIONS, plan.food);
	const dressCodeLabel = findOptionLabel(DRESS_CODE_OPTIONS, plan.dressCode);
	const travelLabel =
		plan.travelDistance === 'unlimited'
			? 'Bárhova, csak együtt'
			: `Max. ${plan.travelDistance} perc`;

	return { dateTypeLabel, moodLabel, timeLabel, foodLabel, dressCodeLabel, travelLabel };
}

// ─── Date Plan Emails (creator confirmation + partner notification) ──────────

function formatDateForSubject(plan: DatePlanInput): string {
	const date = new Date(`${plan.preferredDate}T00:00:00`);
	return new Intl.DateTimeFormat('hu-HU', {
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	}).format(date);
}

function buildDateDetailsHtml(
	plan: DatePlanInput,
	planUrl: string,
	appleCalUrl: string,
	googleCalUrl: string
): string {
	const dateFormatted = new Intl.DateTimeFormat('hu-HU', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		weekday: 'long'
	}).format(new Date(`${plan.preferredDate}T00:00:00`));

	const { dateTypeLabel, moodLabel, timeLabel, foodLabel, dressCodeLabel, travelLabel } =
		resolveLabels(plan);

	const heroLabel = plan.title ? 'A randi neve' : 'A randi típusa';
	const heroValue = plan.title || dateTypeLabel;

	const stats = [
		['Dátum', dateFormatted],
		['Időpont', timeLabel],
		['Hangulat', moodLabel],
		['Keret', formatBudget(plan.budget, plan.budgetCurrency ?? 'EUR')],
		['Helyszín', plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabadban'],
		['Étel', foodLabel],
		['Öltözék', dressCodeLabel],
		['Utazás', travelLabel]
	];

	const statsHtml =
		stats
			.map(([label, value], i) => {
				if (i % 2 === 0) return '<tr>' + statBox(label, value!);
				return statBox(label, value!) + '</tr>';
			})
			.join('') + (stats.length % 2 !== 0 ? '</tr>' : '');

	const notesHtml = plan.notes
		? `<div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:12px;padding:16px;margin-bottom:24px;">
      <p style="margin:0;font-size:11px;color:${T.rosegold500};letter-spacing:1px;text-transform:uppercase;font-family:${SANS};">Megjegyzés</p>
      <p style="margin:8px 0 0;font-size:15px;color:${T.ink900};font-family:${SERIF};font-style:italic;">${plan.notes}</p>
    </div>`
		: '';

	return `
    <div style="background:linear-gradient(135deg,${T.blush500},${T.rosegold500});border-radius:14px;padding:28px;text-align:center;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;color:rgba(255,255,255,0.7);letter-spacing:1.5px;text-transform:uppercase;font-family:${SANS};">${heroLabel}</p>
      <p style="margin:8px 0 0;font-size:26px;color:${T.white};font-family:${SERIF};">${heroValue}</p>
    </div>
    <!-- Stats grid -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      ${statsHtml}
    </table>
    ${notesHtml}
    <!-- CTA buttons -->
    <div style="text-align:center;margin-bottom:8px;">
      ${primaryButton(planUrl, 'Megnézem a részleteket ♥')}
    </div>
    <div style="text-align:center;margin-bottom:24px;">
      ${secondaryButton(appleCalUrl, 'Hozzáadom a naptárhoz')}
    </div>
    <p style="margin:0;font-size:12px;color:${T.ink400};font-family:${SANS};text-align:center;">
      Google Naptárat használsz? <a href="${googleCalUrl}" target="_blank" style="color:${T.blush500};text-decoration:underline;">Itt is felveheted</a>
    </p>
  `;
}

function buildDateDetailsText(
	plan: DatePlanInput,
	planUrl: string,
	appleCalUrl: string,
	googleCalUrl: string
): string {
	const dateFormatted = new Intl.DateTimeFormat('hu-HU', {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		weekday: 'long'
	}).format(new Date(`${plan.preferredDate}T00:00:00`));

	const { dateTypeLabel, moodLabel, timeLabel, foodLabel, dressCodeLabel, travelLabel } =
		resolveLabels(plan);

	return [
		`Randi: ${plan.title || dateTypeLabel}`,
		`Dátum: ${dateFormatted}`,
		`Időpont: ${timeLabel}`,
		`Hangulat: ${moodLabel}`,
		`Keret: ${formatBudget(plan.budget, plan.budgetCurrency ?? 'EUR')}`,
		`Helyszín: ${plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabad ég alatt'}`,
		`Étel: ${foodLabel}`,
		`Öltözék: ${dressCodeLabel}`,
		`Utazás: ${travelLabel}`,
		plan.notes ? `\nMegjegyzés: ${plan.notes}` : '',
		``,
		`Megnézem a részleteket: ${planUrl}`,
		`Hozzáadom a naptárhoz (Apple/Naptár): ${appleCalUrl}`,
		`Hozzáadom a naptárhoz (Google): ${googleCalUrl}`
	]
		.filter(Boolean)
		.join('\n');
}

/** Confirmation email sent to the person who created the date. */
export async function sendDateCreatedConfirmation(
	plan: DatePlanInput,
	planId: string,
	recipient: { name: string; email: string },
	_coupleName: string
): Promise<void> {
	const calUrl = appleCalendarUrl(planId);
	const gCalUrl = generateGoogleCalendarUrl(plan, planId);
	const planUrl = `${config.app.baseUrl}/date/${planId}`;
	const detailsHtml = buildDateDetailsHtml(plan, planUrl, calUrl, gCalUrl);
	const detailsText = buildDateDetailsText(plan, planUrl, calUrl, gCalUrl);

	const html = wrap(
		'Kész is van ♥',
		card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      A randiterv elkészült, a naptárban is ott figyel, az emailben is megtalálod. Nincs más dolgod, csak gyönyörűen megjelenni. ♥
    </p>
    ${detailsHtml}
  `)
	);

	const text = [
		`Togetherly — Kész is van ♥`,
		``,
		`A randiterv elkészült. Nincs más dolgod, csak gyönyörűen megjelenni. ♥`,
		``,
		detailsText,
		``,
		`— Szeretettel ♥ (${config.app.baseUrl})`
	].join('\n');

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: `"${recipient.name}" <${recipient.email}>`,
		subject: `A randi eltervezve ♥ — ${formatDateForSubject(plan)}`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Date created confirmation sent',
		metadata: { messageId: info.messageId, recipientEmail: recipient.email }
	});
}

/** Notification email sent to the partner when someone plans a date for them. */
export async function sendDatePlannedNotification(
	plan: DatePlanInput,
	planId: string,
	recipient: { name: string; email: string },
	coupleName: string,
	senderName: string
): Promise<void> {
	const calUrl = appleCalendarUrl(planId);
	const gCalUrl = generateGoogleCalendarUrl(plan, planId);
	const planUrl = `${config.app.baseUrl}/date/${planId}`;
	const detailsHtml = buildDateDetailsHtml(plan, planUrl, calUrl, gCalUrl);
	const detailsText = buildDateDetailsText(plan, planUrl, calUrl, gCalUrl);

	const html = wrap(
		'Randiterv ♥',
		card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      <strong style="color:${T.ink900};">${senderName}</strong> megtervezett neked egy randit ♥
    </p>
    ${detailsHtml}
  `)
	);

	const text = [
		`Togetherly — Randiterv ♥`,
		``,
		`${senderName} megtervezett neked egy randit ♥`,
		``,
		detailsText,
		``,
		`— Szeretettel ♥ (${config.app.baseUrl})`
	].join('\n');

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: `"${recipient.name}" <${recipient.email}>`,
		subject: `${senderName} megtervezett neked egy randit ♥ — ${formatDateForSubject(plan)}`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Date planned notification sent',
		metadata: { messageId: info.messageId, recipientEmail: recipient.email }
	});
}

export async function sendChristmasGiftNotification(
	recipient: { name: string; email: string },
	senderName: string
): Promise<void> {
	const displayName =
		senderName
			.replace(/[\r\n]/g, ' ')
			.trim()
			.slice(0, 100) || 'A párod';
	const safeRecipientName = escapeHtml(recipient.name);
	const safeSenderName = escapeHtml(displayName);
	const giftUrl = `${config.app.baseUrl}/dashboard/together`;
	const html = `<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
</head>
<body bgcolor="${T.blush50}" style="margin:0;padding:0;background-color:${T.blush50};font-family:${SANS};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${T.blush50}" style="background-color:${T.blush50};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border:1px solid ${T.blush100};border-radius:16px;overflow:hidden;">
      <tr><td align="center" bgcolor="#7f2d48" style="padding:30px 24px;background-color:#7f2d48;">
        <p style="margin:0 0 10px;color:#ffffff !important;font-family:${SANS};font-size:12px;font-weight:bold;letter-spacing:2px;">TOGETHERLY</p>
        <h1 style="margin:0;color:#ffffff !important;font-family:${SERIF};font-size:26px;font-weight:normal;line-height:1.3;">Egy meglepetés vár rád</h1>
        <p style="margin:8px 0 0;color:#fcebf1 !important;font-family:${SANS};font-size:14px;line-height:1.5;">Valaki különleges gondolt rád</p>
      </td></tr>
      <tr><td bgcolor="#ffffff" style="padding:30px 28px;background-color:#ffffff;">
        <p style="margin:0 0 20px;color:${T.ink600};font-family:${SANS};font-size:16px;line-height:1.6;">Szia, <strong style="color:${T.ink900};">${safeRecipientName}</strong>!</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${T.blush50}" style="margin:0 0 24px;border:1px solid ${T.blush100};border-radius:12px;background-color:${T.blush50};">
          <tr><td align="center" style="padding:22px 18px;">
            <p style="margin:0 0 8px;color:${T.rosegold500};font-family:${SANS};font-size:11px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;">MEGLEPETÉS NEKED</p>
            <p style="margin:0;color:${T.ink900};font-family:${SERIF};font-size:22px;line-height:1.3;">Egy ajándék vár rád</p>
            <p style="margin:12px 0 0;color:${T.ink600};font-family:${SANS};font-size:15px;line-height:1.6;"><strong style="color:${T.ink900};">${safeSenderName}</strong> küldte neked. A részleteket csak az ajándék kibontása után láthatod.</p>
          </td></tr>
        </table>
        <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto;">
          <tr><td align="center" bgcolor="#87314f" style="border:1px solid #87314f;border-radius:8px;background-color:#87314f;mso-padding-alt:14px 24px;">
            <a href="${giftUrl}" target="_blank" style="display:inline-block;padding:14px 24px;border:1px solid #87314f;border-radius:8px;background-color:#87314f;color:#ffffff !important;font-family:${SANS};font-size:15px;font-weight:bold;line-height:20px;text-align:center;text-decoration:none;">Megnézem a meglepetést</a>
          </td></tr>
        </table>
        <p style="margin:20px 0 6px;color:${T.ink600};font-family:${SANS};font-size:12px;line-height:1.5;text-align:center;">Ha a gomb nem jelenik meg, ezt a linket is megnyithatod:</p>
        <p style="margin:0;color:${T.rosegold500};font-family:${SANS};font-size:12px;line-height:1.5;text-align:center;word-break:break-all;"><a href="${giftUrl}" target="_blank" style="color:${T.rosegold500} !important;text-decoration:underline;">${giftUrl}</a></p>
      </td></tr>
    </table>
    <p style="margin:20px 0 0;color:${T.ink600};font-family:${SANS};font-size:12px;text-align:center;">Szeretettel ♥ — <a href="${config.app.baseUrl}" style="color:${T.rosegold500} !important;text-decoration:none;">Togetherly</a></p>
  </td></tr>
</table>
</body>
</html>`;
	const text = [
		'Togetherly — Egy meglepetés vár rád',
		'',
		`Szia, ${recipient.name}!`,
		'',
		`${displayName} küldött neked egy meglepetést.`,
		'A részleteket csak az ajándék kibontása után láthatod.',
		'',
		`Nézd meg az ajándékaidat: ${giftUrl}`
	].join('\n');

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipient.email,
		subject: `${displayName} meglepetést küldött neked ♥`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Christmas gift notification sent',
		metadata: { messageId: info.messageId, recipientEmail: recipient.email }
	});
}

// ─── Date Change Notification ────────────────────────────────────────────────

function buildDateChangeEmailHtml(
	dateTitle: string,
	action: 'updated' | 'deleted',
	actorName: string,
	dateUrl: string
): string {
	const actionLabel = action === 'updated' ? 'Frissítve' : 'Törölve';

	const body =
		action === 'updated'
			? `
    <p style="margin:0 0 24px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      <strong style="color:${T.ink900};">${actorName}</strong> frissített egy randitervet:
    </p>
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:14px;padding:24px;margin-bottom:28px;text-align:center;">
      <p style="margin:0;font-size:20px;color:${T.ink900};font-family:${SERIF};">${dateTitle}</p>
    </div>
    <div style="text-align:center;">
      ${primaryButton(dateUrl, 'Megnézem a részleteket ♥')}
    </div>`
			: `
    <p style="margin:0 0 24px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      <strong style="color:${T.ink900};">${actorName}</strong> törölt egy randitervet:
    </p>
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:14px;padding:24px;margin-bottom:28px;text-align:center;">
      <p style="margin:0;font-size:20px;color:${T.ink900};font-family:${SERIF};text-decoration:line-through;opacity:0.7;">${dateTitle}</p>
    </div>
    <p style="margin:0;font-size:14px;color:${T.ink400};font-family:${SANS};text-align:center;">
      A randi törlésre került.
    </p>`;

	return wrap(`Randi ${actionLabel} ♥`, card(body, { textAlign: 'center' }));
}

function buildDateChangeEmailText(
	dateTitle: string,
	action: 'updated' | 'deleted',
	actorName: string,
	dateUrl: string
): string {
	const actionText = action === 'updated' ? 'frissített' : 'törölt';
	return [
		`Togetherly — Randi ${action === 'updated' ? 'frissítve' : 'törölve'}`,
		``,
		`${actorName} ${actionText} egy randitervet: ${dateTitle}`,
		action === 'updated' ? `\nRészletek: ${dateUrl}` : `\nA randi törlésre került.`,
		``,
		`— Togetherly (${config.app.baseUrl})`
	].join('\n');
}

export async function sendDateChangeNotification(
	dateTitle: string,
	action: 'updated' | 'deleted',
	actorName: string,
	recipients: { name: string; email: string }[],
	dateId: string,
	coupleName: string
): Promise<void> {
	const dateUrl = `${config.app.baseUrl}/date/${dateId}`;
	const html = buildDateChangeEmailHtml(dateTitle, action, actorName, dateUrl);
	const text = buildDateChangeEmailText(dateTitle, action, actorName, dateUrl);
	const actionLabel = action === 'updated' ? 'frissítve' : 'törölve';

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipients.map((r) => `"${r.name}" <${r.email}>`).join(', '),
		subject: `${coupleName} — Randi ${actionLabel} ♥ — ${dateTitle}`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Date change notification sent',
		metadata: {
			action,
			messageId: info.messageId,
			recipients: recipients.map((r) => r.email).join(', ')
		}
	});
}

// ─── Couple Name Changed Notification ────────────────────────────────────────

export async function sendCoupleNameChangedNotification(
	actorName: string,
	newName: string,
	recipients: { name: string; email: string }[]
): Promise<void> {
	const body = `
    <p style="margin:0 0 24px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      <strong style="color:${T.ink900};">${actorName}</strong> megváltoztatta a közös tereetek nevét.
    </p>
    <div style="background:${T.blush50};border:1px solid ${T.blush100};border-radius:14px;padding:24px;margin-bottom:24px;text-align:center;">
      <p style="margin:0;font-size:12px;color:${T.rosegold500};letter-spacing:1px;text-transform:uppercase;font-family:${SANS};">Új név</p>
      <p style="margin:8px 0 0;font-size:22px;color:${T.ink900};font-family:${SERIF};">${newName}</p>
    </div>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard`, 'Megnyitom a kezelőpultot')}
    </div>
  `;

	const html = wrap('Név változás ♥', card(body, { textAlign: 'center' }));

	const text = [
		`Togetherly — Név változás ♥`,
		``,
		`${actorName} megváltoztatta a közös teretek nevét.`,
		``,
		`Új név: ${newName}`,
		``,
		`Kezelőpult: ${config.app.baseUrl}/dashboard`,
		``,
		`— Togetherly (${config.app.baseUrl})`
	].join('\n');

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipients.map((r) => `"${r.name}" <${r.email}>`).join(', '),
		subject: `A közös tér neve megváltozott ♥ — ${newName}`,
		html,
		text
	});

	logger.info({
		category: 'Email',
		event: 'Couple name changed notification sent',
		metadata: { messageId: info.messageId, recipients: recipients.map((r) => r.email).join(', ') }
	});
}

// ─── Billing Emails ─────────────────────────────────────────────────────────

export async function sendSubscriptionActivatedEmail(
	recipientEmail: string,
	recipientName: string,
	_coupleId: string
): Promise<void> {
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus előfizetésetek aktiválva lett. ♥
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Mindkét résztvevő élvezheti a Plus előnyöket. A számlázást a vásárló partner kezeli.
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Előfizetés kezelése')}
    </div>
  `);
	const html = wrap('Togetherly Plus aktiválva ♥', body);
	const text = `Togetherly Plus aktiválva.\n\nMindkét résztvevő élvezheti a Plus előnyöket.\n\nKezelés: ${config.app.baseUrl}/dashboard/billing`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Előfizetés aktiválva ♥',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Subscription activated email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendSubscriptionRenewedEmail(
	recipientEmail: string,
	recipientName: string,
	validUntil: Date | null
): Promise<void> {
	const until = validUntil
		? new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }).format(
				validUntil
			)
		: '';
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus előfizetésetek megújult. ♥
    </p>
    ${until ? `<p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">Következő számlázási időszak vége: ${until}</p>` : ''}
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Előfizetés kezelése')}
    </div>
  `);
	const html = wrap('Togetherly Plus megújítva ♥', body);
	const text = `Togetherly Plus megújítva.${until ? ` Következő időszak vége: ${until}` : ''}`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Előfizetés megújítva ♥',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Subscription renewed email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendPaymentFailedEmail(
	recipientEmail: string,
	recipientName: string
): Promise<void> {
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus előfizetésetek utolsó fizetése nem sikerült. ♥
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Kérjük, frissítsd a fizetési módot, hogy az előfizetés aktív maradhasson.
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Fizetési mód frissítése')}
    </div>
  `);
	const html = wrap('Fizetési probléma ♥', body);
	const text = `A Togetherly Plus fizetése nem sikerült. Frissítsd a fizetési módot: ${config.app.baseUrl}/dashboard/billing`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Fizetési probléma',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Payment failed email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendPaymentActionRequiredEmail(
	recipientEmail: string,
	recipientName: string
): Promise<void> {
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A bankod további hitelesítést kér a Togetherly Plus fizetéséhez. ♥
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Kérjük, fejezd be a fizetést a megadott linken.
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Fizetés befejezése')}
    </div>
  `);
	const html = wrap('Hitelesítés szükséges ♥', body);
	const text = `További hitelesítés szükséges a Togetherly Plus fizetéséhez: ${config.app.baseUrl}/dashboard/billing`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Hitelesítés szükséges',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Payment action required email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendSubscriptionCanceledEmail(
	recipientEmail: string,
	recipientName: string,
	periodEnd: Date | null
): Promise<void> {
	const until = periodEnd
		? new Intl.DateTimeFormat('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }).format(
				periodEnd
			)
		: '';
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus előfizetésetek lemondásra került. ♥
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">
      ${until ? `A Plus előnyök ${until} dátumig még elérhetők.` : 'A Plus előnyök a fizetett időszak végéig elérhetők.'}
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Előfizetés kezelése')}
    </div>
  `);
	const html = wrap('Előfizetés lemondva ♥', body);
	const text = `Togetherly Plus lemondva.${until ? ` Előnyök ${until} dátumig elérhetők.` : ''}`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Előfizetés lemondva',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Subscription canceled email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendSubscriptionExpiredEmail(
	recipientEmail: string,
	recipientName: string
): Promise<void> {
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus előfizetésetek lejárt. ♥
    </p>
    <p style="margin:0 0 24px;font-size:15px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Bármikor újra aktiválhatjátok a Plus előnyöket.
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Újraaktiválás')}
    </div>
  `);
	const html = wrap('Előfizetés lejárt ♥', body);
	const text = `Togetherly Plus lejárt. Újraaktiválás: ${config.app.baseUrl}/dashboard/billing`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Előfizetés lejárt',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Subscription expired email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}

export async function sendPlanChangedEmail(
	recipientEmail: string,
	recipientName: string,
	plan: string
): Promise<void> {
	const body = card(`
    <p style="margin:0 0 20px;font-size:16px;color:${T.ink600};font-family:${SANS};text-align:center;">
      Szia ${recipientName || ''}! A Togetherly Plus csomagotok megváltozott: ${plan}. ♥
    </p>
    <div style="text-align:center;">
      ${primaryButton(`${config.app.baseUrl}/dashboard/billing`, 'Előfizetés kezelése')}
    </div>
  `);
	const html = wrap('Csomag megváltozott ♥', body);
	const text = `Togetherly Plus csomag megváltozott: ${plan}`;
	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipientEmail,
		subject: 'Togetherly Plus — Csomag megváltozott',
		html,
		text
	});
	logger.info({
		category: 'Email',
		event: 'Plan changed email sent',
		metadata: { messageId: info.messageId, recipientEmail }
	});
}
