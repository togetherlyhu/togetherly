import nodemailer from 'nodemailer';
import type { DatePlanInput } from '$lib/types/datePlan';
import { config } from '../config/env';
import { generateGoogleCalendarUrl } from './calendar';
import { logger } from './logging/logger';
import {
	DATE_TYPE_OPTIONS,
	MOOD_OPTIONS,
	FOOD_OPTIONS,
	TIME_SLOT_OPTIONS,
	DRESS_CODE_OPTIONS,
	findOptionLabel
} from '$lib/data/questions';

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
			? 'Bárhova, csak veled'
			: `Max. ${plan.travelDistance} perc`;

	return { dateTypeLabel, moodLabel, timeLabel, foodLabel, dressCodeLabel, travelLabel };
}

export async function sendDatePlanEmail(plan: DatePlanInput, planId: string): Promise<void> {
	const calUrl = appleCalendarUrl(planId);
	const gCalUrl = generateGoogleCalendarUrl(plan, planId);
	const planUrl = `${config.app.baseUrl}/plan/success?planId=${planId}`;
	const html = buildEmailHtml(plan, planUrl, calUrl, gCalUrl);

	const recipients = [config.people.ownerEmail, config.people.partnerEmail];

	const info = await getTransporter().sendMail({
		from: `"${config.smtp.fromName}" <${config.smtp.fromEmail}>`,
		to: recipients.join(', '),
		subject: `Randi eltervezve, babám ♥ — ${formatDateForSubject(plan)}`,
		html,
		text: buildEmailText(plan, planUrl, calUrl, gCalUrl)
	});

	logger.info(`Email sent (messageId=${info.messageId}) to ${recipients.join(', ')}`);
}

function formatDateForSubject(plan: DatePlanInput): string {
	const date = new Date(`${plan.preferredDate}T00:00:00`);
	return new Intl.DateTimeFormat('hu-HU', {
		year: 'numeric',
		month: 'long',
		day: 'numeric'
	}).format(date);
}

function buildEmailHtml(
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

	return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#FFF5F7;font-family:Georgia,'Times New Roman',serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF5F7;padding:40px 20px;">
<tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
  <!-- Header -->
  <tr><td style="background:linear-gradient(135deg,#E8879E,#C98B8E);border-radius:16px 16px 0 0;padding:40px 32px;text-align:center;">
    <p style="margin:0;font-size:14px;color:rgba(255,255,255,0.8);letter-spacing:1px;">KETTESBEN</p>
    <h1 style="margin:12px 0 0;font-size:28px;color:#fff;font-weight:normal;">Elkészült a randink ♥</h1>
  </td></tr>

  <!-- Body -->
  <tr><td style="background:#fff;padding:32px;border:1px solid #F3D5DA;border-top:none;">
    <p style="margin:0 0 20px;font-size:16px;color:#5C4040;">
      Szia, nyuszim! Itt a randink, amit megbeszéltünk:
    </p>

    <!-- Date type hero -->
    <div style="background:linear-gradient(135deg,#FADADD,#F8C8DC);border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
      <p style="margin:0;font-size:13px;color:#B76E79;letter-spacing:1px;text-transform:uppercase;">A randink típusa</p>
      <p style="margin:8px 0 0;font-size:24px;color:#5C4040;">${dateTypeLabel}</p>
    </div>

    <!-- Details grid -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">DÁTUM</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${dateFormatted}</p>
          </div>
        </td>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">IDŐPONT</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${timeLabel}</p>
          </div>
        </td>
      </tr>
      <tr>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">HANGULAT</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${moodLabel}</p>
          </div>
        </td>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">KERET</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${plan.budget} €</p>
          </div>
        </td>
      </tr>
      <tr>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">HELYSZÍN</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabadban'}</p>
          </div>
        </td>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">ÉTEL</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${foodLabel}</p>
          </div>
        </td>
      </tr>
      <tr>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">ÖLTÖZÉK</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${dressCodeLabel}</p>
          </div>
        </td>
        <td width="50%" style="padding:8px;">
          <div style="background:#FFF5F7;border-radius:10px;padding:16px;">
            <p style="margin:0;font-size:12px;color:#B76E79;">UTAZÁS</p>
            <p style="margin:4px 0 0;font-size:15px;color:#5C4040;">${travelLabel}</p>
          </div>
        </td>
      </tr>
    </table>

    ${
			plan.notes
				? `
    <div style="background:#FFF5F7;border-radius:10px;padding:16px;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;color:#B76E79;">MEGJEGYZÉS</p>
      <p style="margin:8px 0 0;font-size:15px;color:#5C4040;font-style:italic;">${plan.notes}</p>
    </div>`
				: ''
		}

    <!-- Action buttons -->
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr>
        <td align="center" style="padding:0 4px;">
          <a href="${planUrl}" target="_blank" style="display:inline-block;background:linear-gradient(135deg,#E8879E,#C98B8E);color:#fff;text-decoration:none;font-size:15px;font-family:Georgia,'Times New Roman',serif;padding:14px 28px;border-radius:10px;font-weight:bold;">
            Megnézem a tervet ♥
          </a>
        </td>
        <td align="center" style="padding:0 4px;">
          <a href="${appleCalUrl}" target="_blank" style="display:inline-block;background:#fff;color:#E8879E;text-decoration:none;font-size:15px;font-family:Georgia,'Times New Roman',serif;padding:14px 28px;border-radius:10px;border:2px solid #E8879E;font-weight:bold;">
            Hozzáadom a naptárhoz
          </a>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 8px;font-size:13px;color:#8C7070;text-align:center;">
      Kattints bátran a gombokra, drágám! ♥
    </p>
    <p style="margin:0;font-size:12px;color:#B8A0A0;text-align:center;">
      Google Naptárat használsz? <a href="${googleCalUrl}" target="_blank" style="color:#E8879E;text-decoration:underline;">Itt is felveheted</a>
    </p>
  </td></tr>

  <!-- Footer -->
  <tr><td style="padding:24px 32px;text-align:center;">
    <p style="margin:0;font-size:12px;color:#B8A0A0;">
      Neked szeretettel ♥ — <a href="${config.app.baseUrl}" style="color:#E8879E;text-decoration:none;">Randitervező 2000</a>
    </p>
  </td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function buildEmailText(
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
		`KETTESBEN — Elkészült a randink, babám ♥`,
		``,
		`Randi: ${dateTypeLabel}`,
		`Dátum: ${dateFormatted}`,
		`Időpont: ${timeLabel}`,
		`Hangulat: ${moodLabel}`,
		`Keret: ${plan.budget} €`,
		`Helyszín: ${plan.indoorOutdoor === 'indoor' ? 'Fedél alatt' : 'Szabad ég alatt'}`,
		`Étel: ${foodLabel}`,
		`Öltözék: ${dressCodeLabel}`,
		`Utazás: ${travelLabel}`,
		plan.notes ? `\nMegjegyzés: ${plan.notes}` : '',
		``,
		`Megnézem a tervet: ${planUrl}`,
		`Hozzáadom a naptárhoz (Apple/Naptár): ${appleCalUrl}`,
		`Hozzáadom a naptárhoz (Google): ${googleCalUrl}`,
		``,
		`— Neked szeretettel ♥ (${config.app.baseUrl})`
	]
		.filter(Boolean)
		.join('\n');
}
