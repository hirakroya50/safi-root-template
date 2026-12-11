import React, { useEffect } from 'react'
import { AuthDialog } from './components/AuthDialog'
import { AuthProvider } from './components/AuthProvider'
import { BrandingProvider } from './components/BrandingProvider'
import { ChatPane } from './components/ChatPane'
import { SiteHeader } from './components/SiteHeader'
import { ConsentGate } from './components/ConsentGate'
import { ServiceOrder } from './components/ServiceOrder'
import { ShopDesk } from './components/ShopDesk'
import { Workspace } from './components/Workspace'
import { readConfig, themeVars } from './config'

const App: React.FC = () => {
  const config = readConfig()

  useEffect(() => {
    document.title = config.brandName || config.displayName
    const style = themeVars(config.palette, config.theme)
    const root = document.documentElement
    for (const [key, value] of Object.entries(style)) {
      if (typeof value === 'string' && key.startsWith('--')) root.style.setProperty(key, value)
    }
  }, [config])

  return (
    <BrandingProvider value={config}>
      <AuthProvider>
      <ConsentGate>
      <div className="safi-app" style={themeVars(config.palette, config.theme)}>
        <a className="safi-skip" href="#offerings">
          Skip to {config.sections.offerings.toLowerCase()}
        </a>
        <div className="safi-sticky">
          <p className="safi-template-banner">
            <span>This is a template UI...</span>
            <span className="safi-template-company">Lotus AI Works Inc.</span>
          </p>
          <SiteHeader />
        </div>
        <div className="safi-frame">
          <main className="safi-main" id="top">
            <section className="safi-hero">
              <div className="safi-hero-copy">
                <p className="safi-kicker">{config.brandName || config.subtitle}</p>
                <h1>{config.displayName}</h1>
                <p className="safi-intro">{config.intro}</p>
                <a className="safi-action" href={config.primaryAction.href}>
                  {config.primaryAction.label}
                </a>
              </div>

              {config.highlights.length > 0 ? (
                <dl className="safi-highlights">
                  {config.highlights.map((fact) => (
                    <div key={fact.label}>
                      <dt>{fact.label}</dt>
                      <dd>{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </section>

            <Workspace />

            <section className="safi-about" id="about" aria-labelledby="about-title">
              <h2 id="about-title">{config.sections.about}</h2>
              <p>{config.about}</p>
            </section>

            <section className="safi-contact" id="contact" aria-labelledby="contact-title">
              <h2 id="contact-title">{config.sections.contact}</h2>
              {config.contact.length === 0 ? (
                <p className="safi-empty">Contact details from the configuration will show here.</p>
              ) : (
                <dl>
                  {config.contact.map((item) => (
                    <div key={item.label}>
                      <dt>{item.label}</dt>
                      <dd>
                        {item.href ? <a href={item.href}>{item.value}</a> : item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            <ServiceOrder />
            <ShopDesk />
          </main>
          <aside className="safi-branding">
            <ChatPane />
          </aside>
        </div>
        <p className="safi-colophon">Template UI by Lotus AI Works Inc.</p>
        <AuthDialog />
      </div>
      </ConsentGate>
      </AuthProvider>
    </BrandingProvider>
  )
}

export default App
