const BREVO_SMTP_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email'
const DEFAULT_TIMEOUT_MS = 15000

/**
 * Send a transactional email via Brevo's HTTPS v3 API.
 * Uses HTTPS port 443 so it works on hosts that block outbound SMTP ports.
 */
async function sendEmail({
	to,
	subject,
	text,
	html,
	timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
	const apiKey = process.env.BREVO_API_KEY?.trim()
	const fromEmail = process.env.MAIL_FROM_EMAIL?.trim()
	const fromName = process.env.MAIL_FROM_NAME?.trim() || 'Safar'

	if (!apiKey) {
		throw new Error('BREVO_API_KEY is not configured')
	}
	if (!fromEmail) {
		throw new Error('MAIL_FROM_EMAIL is not configured')
	}

	const recipients = Array.isArray(to) ? to : [to]
	const payload = {
		sender: { name: fromName, email: fromEmail },
		to: recipients.map(recipient =>
			typeof recipient === 'string' ? { email: recipient } : recipient
		),
		subject,
		...(text ? { textContent: text } : {}),
		...(html ? { htmlContent: html } : {}),
	}

	const response = await fetch(BREVO_SMTP_EMAIL_URL, {
		method: 'POST',
		headers: {
			accept: 'application/json',
			'content-type': 'application/json',
			'api-key': apiKey,
		},
		body: JSON.stringify(payload),
		signal: AbortSignal.timeout(timeoutMs),
	})

	const rawBody = await response.text()
	let data = null
	if (rawBody) {
		try {
			data = JSON.parse(rawBody)
		} catch {
			data = { rawBody }
		}
	}

	if (!response.ok) {
		const detail = data?.message || data?.rawBody || response.statusText
		throw new Error(`Brevo API error (${response.status}): ${detail}`)
	}

	return data
}

module.exports = { sendEmail }
