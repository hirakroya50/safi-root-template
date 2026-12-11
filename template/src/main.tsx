import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/globals.css'

async function loadExample() {
  const win = window as Window & { __SAFI_CONFIG__?: unknown }
  if (win.__SAFI_CONFIG__ !== undefined) return
  const requested = new URLSearchParams(window.location.search).get('example')
  const example = requested && /^[a-z0-9-]+$/.test(requested) ? requested : 'lotus-atelier'
  try {
    const response = await fetch(`/examples/${example}.json`, { cache: 'no-store' })
    if (!response.ok) return
    const kind = response.headers.get('content-type') ?? ''
    if (!kind.includes('json')) return
    win.__SAFI_CONFIG__ = await response.json()
  } catch {
    /* keep default sample when the example file is missing or misrouted */
  }
}

loadExample().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  )
})