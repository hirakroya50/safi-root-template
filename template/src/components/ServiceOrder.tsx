import React, { useEffect, useState } from 'react'
import { useBranding } from './BrandingProvider'

function askLabel(ask: string): string {
  const known: Record<string, string> = {
    name: 'Your name',
    email: 'Email',
    'business-name': 'Business name',
    'what-to-handle': 'What should the service handle?',
  }
  return known[ask] ?? ask.replace(/-/g, ' ')
}

function money(amountMinor: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amountMinor / 100)
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency.toUpperCase()}`
  }
}

export const ServiceOrder: React.FC = () => {
  const config = useBranding()
  const order = config.siteOrder
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [paid, setPaid] = useState(false)

  useEffect(() => {
    if (!order) return
    const params = new URLSearchParams(window.location.search)
    const sessionId = params.get('session_id')
    if (!sessionId) {
      if (params.get('checkout') === 'cancelled') {
        setPaid(false)
        setMessage('Checkout was cancelled. This order is not paid.')
      }
      return
    }
    let cancelled = false
    const confirm = async () => {
      try {
        const response = await fetch('/api/confirm_checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId }),
        })
        const body = (await response.json()) as { status?: string; error?: string }
        if (cancelled) return
        if (body.status === 'paid') {
          setPaid(true)
          setMessage('Stripe confirmed this payment. The order is paid.')
          return
        }
        setPaid(false)
        setMessage(body.error || 'Stripe has not confirmed payment. This order is not paid.')
      } catch {
        if (!cancelled) setMessage('The payment status could not be checked.')
      }
    }
    void confirm()
    return () => {
      cancelled = true
    }
  }, [order])

  if (!order) return null

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setPending(true)
    setPaid(false)
    setMessage('')
    try {
      const response = await fetch('/api/start_order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          item: order.item.name,
          answers,
          currency: order.payment.currency,
          amount_minor: order.payment.amount_minor,
        }),
      })
      const body = (await response.json()) as { url?: string; error?: string; order_guid?: string }
      if (!response.ok || !body.url) {
        setMessage(body.error || 'The order could not be started.')
        return
      }
      try {
        if (sessionStorage.getItem('safi_consent') === 'yes' && config.analyticsEnabled) {
          void fetch('/api/collect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: 'order.started',
              data: { order_guid: body.order_guid },
            }),
          })
        }
      } catch {
        /* analytics must not block payment */
      }
      window.location.assign(body.url)
    } catch {
      setMessage('The order could not be started.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="safi-desk safi-order" id="shop" aria-labelledby="order-title">
      <h2 id="order-title">Order the service</h2>
      <form className="safi-order-card" onSubmit={submit}>
        <div className="safi-order-summary">
          <p className="safi-meta">{order.payment.mode === 'test' ? 'Stripe sandbox' : 'Payment'}</p>
          <h3>{order.item.name}</h3>
          <p>{order.item.description}</p>
          <p className="safi-order-price">{money(order.payment.amount_minor, order.payment.currency)}</p>
        </div>
        {order.asks.map((ask) => (
          <label className="safi-field" key={ask}>
            {askLabel(ask)}
            {ask === 'what-to-handle' ? (
              <textarea
                required
                rows={3}
                value={answers[ask] ?? ''}
                onChange={(event) => setAnswers((current) => ({ ...current, [ask]: event.target.value }))}
              />
            ) : (
              <input
                required
                type={ask === 'email' ? 'email' : 'text'}
                autoComplete={ask === 'email' ? 'email' : 'name'}
                value={answers[ask] ?? ''}
                onChange={(event) => setAnswers((current) => ({ ...current, [ask]: event.target.value }))}
              />
            )}
          </label>
        ))}
        {message ? <p className={paid ? 'safi-note' : 'safi-error'}>{message}</p> : null}
        <button className="safi-button" type="submit" disabled={pending}>
          {pending ? 'Starting checkout…' : `Pay ${money(order.payment.amount_minor, order.payment.currency)}`}
        </button>
      </form>
    </section>
  )
}
