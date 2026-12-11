import React, { useEffect, useState } from 'react'
import { useBranding } from './BrandingProvider'

const STORAGE_KEY = 'safi_consent'

export const ConsentGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const config = useBranding()
  const [visible, setVisible] = useState(config.consentRequired)

  useEffect(() => {
    if (!config.consentRequired) return
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY)
      if (stored === 'yes' || stored === 'no') setVisible(false)
    } catch {
      setVisible(false)
    }
  }, [config.consentRequired])

  const answer = (given: boolean) => {
    try {
      sessionStorage.setItem(STORAGE_KEY, given ? 'yes' : 'no')
    } catch {
      /* ignore */
    }
    void fetch('/api/record_consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ given }),
    })
    setVisible(false)
    if (given && config.analyticsEnabled) {
      void fetch('/api/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'page.viewed', data: { path: window.location.pathname } }),
      })
    }
  }

  if (!config.consentRequired) return <>{children}</>

  return (
    <>
      {children}
      {visible ? (
        <div className="safi-consent" role="dialog" aria-labelledby="consent-title">
          <div className="safi-consent-panel">
            <h2 id="consent-title">Privacy choices</h2>
            <p>We use necessary cookies to run the site and optional analytics to improve it.</p>
            <div className="safi-form-actions">
              <button type="button" className="safi-button safi-button-quiet" onClick={() => answer(false)}>
                Decline analytics
              </button>
              <button type="button" className="safi-button" onClick={() => answer(true)}>
                Allow analytics
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}