import type { IncomingMessage, ServerResponse } from 'node:http'
import type { InstanceConfig } from '../config.ts'

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  return raw ? JSON.parse(raw) : {}
}

const consentLog: { given: boolean; at: string }[] = []
const collectLog: { name: string; data: unknown; at: string }[] = []

interface CommerceOptions {
  stripeKey: string
  configFor: (req: IncomingMessage) => InstanceConfig
}

function originOf(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-proto']
  const proto = (Array.isArray(forwarded) ? forwarded[0] : forwarded) || 'http'
  return `${proto}://${req.headers.host || 'localhost:5173'}`
}

function returnUrl(req: IncomingMessage, rawQuery: string): string {
  const referer = req.headers.referer
  const url = new URL(`${originOf(req)}/`)
  if (typeof referer === 'string') {
    try {
      const from = new URL(referer)
      url.pathname = from.pathname || '/'
      const example = from.searchParams.get('example')
      if (example && /^[a-z0-9-]+$/.test(example)) url.searchParams.set('example', example)
    } catch {
      /* keep the dev origin */
    }
  }
  const base = url.toString()
  if (!rawQuery) return base
  return `${base}${base.includes('?') ? '&' : '?'}${rawQuery}`
}

async function stripeRequest(
  key: string,
  path: string,
  method: 'GET' | 'POST',
  params?: URLSearchParams,
): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: params,
  })
  const data = (await response.json()) as Record<string, unknown>
  return { ok: response.ok, data }
}

function stripeMessage(data: Record<string, unknown>): string {
  const error = data.error
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return 'Stripe could not start the payment.'
}

export function createSafiCommerceHandler(options: CommerceOptions = {
  stripeKey: '',
  configFor: () => ({ siteOrder: undefined }) as InstanceConfig,
}) {
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const pathname = (req.url ?? '').split('?')[0]
    if (req.method === 'OPTIONS') {
      res.statusCode = 204
      res.setHeader('Allow', 'POST')
      res.end()
      return
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method not allowed' })
      return
    }
    try {
      const body = await readJson(req)
      const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {}

      if (pathname === '/api/record_consent') {
        consentLog.push({ given: record.given === true, at: new Date().toISOString() })
        res.statusCode = 204
        res.end()
        return
      }

      if (pathname === '/api/collect') {
        const name = typeof record.name === 'string' ? record.name : 'page.viewed'
        collectLog.push({ name, data: record.data ?? {}, at: new Date().toISOString() })
        res.statusCode = 204
        res.end()
        return
      }

      if (pathname === '/api/start_order') {
        const order = options.configFor(req).siteOrder
        if (!order) {
          sendJson(res, 400, { error: 'This site has no order item.' })
          return
        }
        if (order.payment.mode !== 'test') {
          sendJson(res, 400, { error: 'Only a Stripe test payment is supported.' })
          return
        }
        const key = options.stripeKey.trim()
        if (!key.startsWith('sk_test_')) {
          sendJson(res, 501, {
            error: 'Add a Stripe test secret key (sk_test_…) as STRIPE_SECRET_KEY, then restart the dev server.',
          })
          return
        }
        const params = new URLSearchParams()
        params.set('mode', 'payment')
        params.set('success_url', returnUrl(req, 'session_id={CHECKOUT_SESSION_ID}'))
        params.set('cancel_url', returnUrl(req, 'checkout=cancelled'))
        params.set('line_items[0][quantity]', '1')
        params.set('line_items[0][price_data][currency]', order.payment.currency)
        params.set('line_items[0][price_data][unit_amount]', String(order.payment.amount_minor))
        params.set('line_items[0][price_data][product_data][name]', order.item.name)
        const created = await stripeRequest(key, 'checkout/sessions', 'POST', params)
        const url = created.data.url
        if (!created.ok || typeof url !== 'string') {
          sendJson(res, 502, { error: stripeMessage(created.data) })
          return
        }
        sendJson(res, 200, { url, order_guid: created.data.id, status: 'started' })
        return
      }

      if (pathname === '/api/confirm_checkout') {
        const sessionId = typeof record.session_id === 'string' ? record.session_id : ''
        if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
          sendJson(res, 400, { error: 'Missing Stripe session.', status: 'started' })
          return
        }
        const key = options.stripeKey.trim()
        if (!key.startsWith('sk_test_')) {
          sendJson(res, 501, { error: 'Stripe confirm is not configured.', status: 'started' })
          return
        }
        const found = await stripeRequest(key, `checkout/sessions/${sessionId}`, 'GET')
        if (!found.ok) {
          sendJson(res, 402, { error: stripeMessage(found.data), status: 'started' })
          return
        }
        const paid = found.data.payment_status === 'paid'
        sendJson(res, 200, { status: paid ? 'paid' : 'started' })
        return
      }

      sendJson(res, 404, { error: 'Not found' })
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON' })
    }
  }
}
