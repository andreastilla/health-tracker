import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { app } from '@/server/app'
import { emailMethod, smtpOptions } from '@/server/email'

// A public site through Tailscale Funnel (TAILSCALE_FUNNEL=1) instead of the Cloudflare tunnel.
describe('public site through Tailscale Funnel', () => {
  beforeAll(() => void (process.env.TAILSCALE_FUNNEL = '1'))
  afterAll(() => void delete process.env.TAILSCALE_FUNNEL)

  const fromInternet = (ip: string, extra: Record<string, string> = {}) => ({
    authorization: '',
    'tailscale-funnel-request': '?1',
    'x-forwarded-for': ip,
    ...extra,
  })

  test('a visitor from the internet cannot create the owner account', async () => {
    const res = await app.request('/api/auth/setup', {
      method: 'POST',
      headers: { ...fromInternet('203.0.113.50'), 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'chiunque@example.com', consent: true, adult: true }),
    })
    expect(res.status).toBe(403)
    expect(await res.json()).toEqual({ error: 'setup_tailnet_only' })
  })

  test('each visitor is limited by their own address; a made-up CF-Connecting-IP changes nothing', async () => {
    const from = (ip: string, cf: string) => app.request('/api/auth/invite/not-a-code', { headers: fromInternet(ip, { 'cf-connecting-ip': cf }) })
    for (let i = 0; i < 30; i++) expect((await from('203.0.113.60', `10.0.0.${i}`)).status).toBe(200)
    expect((await from('203.0.113.60', '10.0.1.1')).status).toBe(429)
    // Another visitor, and the owner on the tailnet, can still get in.
    expect((await from('203.0.113.61', '10.0.1.1')).status).toBe(200)
    expect((await app.request('/api/auth/invite/not-a-code', { headers: { authorization: '' } })).status).toBe(200)
  })
})

describe('email without a domain of its own', () => {
  test('Resend when its key is set, else SMTP (Gmail) with user and app password, else only the log', () => {
    expect(emailMethod({ RESEND_API_KEY: 're_x', SMTP_USER: 'a@gmail.com', SMTP_PASSWORD: 'p' })).toBe('resend')
    expect(emailMethod({ SMTP_USER: 'a@gmail.com', SMTP_PASSWORD: 'p' })).toBe('smtp')
    expect(emailMethod({ SMTP_USER: 'a@gmail.com' })).toBe('log')
    expect(emailMethod({})).toBe('log')
  })

  test('SMTP defaults to Gmail over TLS; port 587 asks for STARTTLS', () => {
    expect(smtpOptions({ SMTP_USER: 'a@gmail.com', SMTP_PASSWORD: 'p' })).toMatchObject({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: 'a@gmail.com', pass: 'p' },
    })
    expect(smtpOptions({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '587' })).toMatchObject({
      host: 'smtp.example.com',
      port: 587,
      secure: false,
      requireTLS: true,
    })
  })
})
