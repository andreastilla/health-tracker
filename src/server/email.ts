import nodemailer from 'nodemailer'

/*
  Email out (sign-in codes), through one of:
  - Resend's API: RESEND_API_KEY and EMAIL_FROM (a sender on a domain verified in Resend, e.g.
    "NunMollapp <noreply@nunmollapp.com>") in .env;
  - SMTP, for a setup with no domain of its own: SMTP_USER and SMTP_PASSWORD (for Gmail the address and
    an app password, myaccount.google.com/apppasswords), SMTP_HOST/SMTP_PORT default to Gmail's
    (smtp.gmail.com, 465). EMAIL_FROM is optional there: Gmail sends from the account's own address.
  Resend wins when both are set. Without either nothing is sent: the message is printed to the server
  log, which is enough in development. Sending never breaks the request that triggered it: a failure
  is logged and reported as false.
*/
export type Email = { to: string; subject: string; text: string }

type Env = Record<string, string | undefined>

/** Which way emails go out with this environment. */
export function emailMethod(env: Env = process.env): 'resend' | 'smtp' | 'log' {
  if (env.RESEND_API_KEY) return 'resend'
  if (env.SMTP_USER && env.SMTP_PASSWORD) return 'smtp'
  return 'log'
}

/** The SMTP connection settings (Gmail's unless SMTP_HOST/SMTP_PORT say otherwise). */
export function smtpOptions(env: Env = process.env) {
  const port = Number(env.SMTP_PORT || 465)
  return {
    host: env.SMTP_HOST || 'smtp.gmail.com',
    port,
    // 465 is TLS from the start; 587 (and 25) upgrade with STARTTLS, which nodemailer then requires.
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: env.SMTP_USER ?? '', pass: env.SMTP_PASSWORD ?? '' },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 15_000,
  }
}

async function viaResend(e: Email, key: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || 'NunMollapp <noreply@nunmollapp.com>', to: [e.to], subject: e.subject, text: e.text }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 200)}`)
}

let smtp: ReturnType<typeof nodemailer.createTransport> | undefined

async function viaSmtp(e: Email) {
  smtp ??= nodemailer.createTransport(smtpOptions())
  const from = process.env.EMAIL_FROM || `NunMollapp <${process.env.SMTP_USER}>`
  await smtp.sendMail({ from, to: e.to, subject: e.subject, text: e.text })
}

async function send(e: Email) {
  const method = emailMethod()
  if (method === 'resend') return viaResend(e, process.env.RESEND_API_KEY!)
  if (method === 'smtp') return viaSmtp(e)
  console.log(`email not sent (no RESEND_API_KEY or SMTP_USER/SMTP_PASSWORD) to ${e.to}: ${e.subject}\n${e.text}`)
}

let sender: (e: Email) => Promise<void> = send

/** Tests catch the emails instead of sending them. */
export const useEmailSenderForTests = (fn: (e: Email) => Promise<void>) => (sender = fn)

export async function sendEmail(e: Email) {
  try {
    await sender(e)
    return true
  } catch (err) {
    console.error('email failed', (err as Error).message)
    return false
  }
}
