import { createClient } from '@supabase/supabase-js'
import type { IncomingMessage, ServerResponse } from 'node:http'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function explainSignupError(message: string): string {
  if (/already registered|already been registered|duplicate/i.test(message)) {
    return 'An account with that email already exists. Log in instead.'
  }
  if (/fetch failed|enotfound|network/i.test(message)) {
    return 'Could not reach Supabase. Check VITE_SUPABASE_URL in the template .env and restart the dev server.'
  }
  return message
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw ? JSON.parse(raw) : {}
}

export function createAuthSignupHandler(env: Record<string, string>) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.setHeader('Allow', 'POST')
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Send sign-up details with POST.' })
      return
    }

    const url = env.SUPABASE_URL?.trim() || env.VITE_SUPABASE_URL?.trim()
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    if (!url || !serviceKey) {
      sendJson(res, 503, {
        error:
          'Sign-up is not configured. Add SUPABASE_SERVICE_ROLE_KEY (server-only) to the template .env and restart Vite.',
      })
      return
    }

    let body: unknown
    try {
      body = await readJsonBody(req)
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body.' })
      return
    }
    const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
    const email = typeof record.email === 'string' ? record.email.trim() : ''
    const password = typeof record.password === 'string' ? record.password : ''
    const userMetadata =
      record.userMetadata && typeof record.userMetadata === 'object'
        ? (record.userMetadata as Record<string, unknown>)
        : undefined

    if (!EMAIL_PATTERN.test(email)) {
      sendJson(res, 400, { error: 'Enter a valid email.' })
      return
    }
    if (password.length < 6) {
      sendJson(res, 400, { error: 'Use at least 6 characters for the password.' })
      return
    }

    const admin = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      ...(userMetadata && Object.keys(userMetadata).length > 0 ? { user_metadata: userMetadata } : {}),
    })
    if (error) {
      sendJson(res, 400, { error: explainSignupError(error.message) })
      return
    }
    res.statusCode = 204
    res.end()
  }
}