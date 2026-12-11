import type { CSSProperties } from 'react'

export interface Palette {
  /** Page background and base surfaces */
  primary: string
  /** Buttons, accents, and brand highlights */
  secondary: string
  /** Main body text on the background */
  tertiary: string
}

export interface NavLink {
  label: string
  href: '#top' | '#offerings' | '#about' | '#contact' | '#shop' | '#analytics'
}

export interface Highlight {
  label: string
  value: string
}

export interface Offering {
  meta?: string
  title: string
  detail: string
}

export interface ContactItem {
  label: string
  value: string
  href?: string
}

export interface SiteOrderConfig {
  item: { name: string; description: string }
  asks: string[]
  payment: {
    provider: 'stripe'
    mode: 'test' | 'live'
    amount_minor: number
    currency: string
  }
}

export interface ThemeTokens {
  radius: string
  fontSans: string
  fontDisplay: string
}

export interface InstanceConfig {
  appId: string
  displayName: string
  brandName?: string
  subtitle: string
  palette: Palette
  theme?: ThemeTokens
  intro: string
  about: string
  navigation: NavLink[]
  sections: {
    offerings: string
    about: string
    contact: string
  }
  highlights: Highlight[]
  offerings: Offering[]
  contact: ContactItem[]
  primaryAction: NavLink
  siteOrder?: SiteOrderConfig
  consentRequired?: boolean
  analyticsEnabled?: boolean
}

const PAGE_LINKS = ['#top', '#offerings', '#about', '#contact', '#shop', '#analytics'] as const
const SAFE_HREF =
  /^(#(top|offerings|about|contact)|mailto:[^\s@]+@[^\s@]+\.[^\s@]+|tel:\+?[0-9][0-9().\- ]{2,20})$/

const atelierTheme: ThemeTokens = {
  radius: '28px',
  fontSans: 'Figtree',
  fontDisplay: 'Sora',
}

const lotusContact: ContactItem[] = [
  { label: 'Email', value: 'info@lotusaiworks.com', href: 'mailto:info@lotusaiworks.com' },
  { label: 'Phone', value: '+1 408-465-7878', href: 'tel:+14084657878' },
  { label: 'Studio', value: 'Los Angeles, CA 90064' },
]

const sample: InstanceConfig = {
  appId: 'lotus-ai-works',
  brandName: 'Lotus AI Works',
  displayName: 'A custom AI service built around your business',
  subtitle:
    'Your customers reach it by email and phone. A named person at Lotus AI Works watches over it and steps in when needed.',
  palette: { primary: '#F3EDE4', secondary: '#5B3DF5', tertiary: '#241B3A' },
  theme: atelierTheme,
  intro:
    'Your customers reach it by email and phone. A named person at Lotus AI Works watches over it and steps in when needed.',
  about:
    'Before anything is built, the customer is onboarded to their own cloud: an AWS account that the customer owns and grants Lotus AI Works access to. The service is built and runs there.',
  navigation: [
    { label: 'Offer', href: '#offerings' },
    { label: 'Order', href: '#shop' },
    { label: 'About', href: '#about' },
    { label: 'Contact', href: '#contact' },
  ],
  sections: { offerings: 'The offer', about: 'How it runs', contact: 'Contact' },
  highlights: [
    { label: 'Own cloud', value: 'Your AWS account' },
    { label: 'Four weeks', value: 'Start to running' },
    { label: 'Consult', value: 'The first is free' },
  ],
  offerings: [
    {
      meta: 'own-cloud',
      title: 'Your own cloud comes first',
      detail:
        'Before anything is built, the customer is onboarded to their own cloud: an AWS account that the customer owns and grants Lotus AI Works access to. The service is built and runs there.',
    },
    {
      meta: 'four-weeks',
      title: 'Four weeks from start to running',
      detail:
        'Delivery takes four weeks. Week 1 is consulting, when Lotus AI Works learns the business. Weeks 2 and 3 are building. Week 4 is deploying, and the service is running at the end of it.',
    },
    {
      meta: 'first-consultation',
      title: 'The first consultation is free',
      detail: 'The first consultation with Lotus AI Works is free.',
    },
  ],
  contact: lotusContact,
  primaryAction: { label: 'Start your service', href: '#shop' },
  siteOrder: {
    item: {
      name: 'Start your custom AI service',
      description: 'A test payment used to prove ordering. The real amount is not yet decided.',
    },
    asks: ['name', 'email', 'business-name', 'what-to-handle'],
    payment: { provider: 'stripe', mode: 'test', amount_minor: 100, currency: 'usd' },
  },
  consentRequired: true,
  analyticsEnabled: true,
}

export const defaultConfig: InstanceConfig = sample

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown, max: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  return trimmed.slice(0, max)
}

function pageHref(value: unknown): NavLink['href'] | undefined {
  return typeof value === 'string' && PAGE_LINKS.includes(value as NavLink['href'])
    ? (value as NavLink['href'])
    : undefined
}

function safeHref(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const href = value.trim()
  return SAFE_HREF.test(href) ? href : undefined
}

function readNav(value: unknown): NavLink[] {
  if (!Array.isArray(value)) return []
  return value.slice(0, 4).flatMap((item) => {
    if (!isRecord(item)) return []
    const href = pageHref(item.href)
    const label = text(item.label, 32)
    return href && label ? [{ label, href }] : []
  })
}

export function monogram(name: string): string {
  const words = name.split(/\s+/).filter((word) => /[A-Za-z0-9]/.test(word))
  if (words.length === 0) return 'SA'
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
}

function defaultTertiaryForBase(base: string): string {
  const rgb = parseColor(base)
  if (!rgb) return '#2a241c'
  return luminance(rgb) > 0.55 ? '#2a241c' : '#f3eee6'
}

function labelFromId(id: string): string {
  const cleaned = id.replace(/-/g, ' ').trim()
  if (!cleaned) return 'Fact'
  return cleaned
    .slice(0, 24)
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function readTheme(branding: Record<string, unknown>): ThemeTokens | undefined {
  const type = isRecord(branding.typography) ? branding.typography : null
  if (!type) return undefined
  const radius = text(type.radius, 8)
  const fontSans = text(type.fontSans, 40)
  const fontDisplay = text(type.fontDisplay, 40)
  return {
    radius: /^\d+(\.\d+)?(px|rem)$/.test(radius) ? radius : '28px',
    fontSans: /^[A-Za-z0-9 ]+$/.test(fontSans) ? fontSans : 'Figtree',
    fontDisplay: /^[A-Za-z0-9 ]+$/.test(fontDisplay) ? fontDisplay : 'Sora',
  }
}

function readPalette(palette: Record<string, unknown>): Palette {
  const defaults = defaultConfig.palette
  if (typeof palette.background === 'string' && palette.background.trim()) {
    const base = text(palette.background, 40, defaults.primary)
    const accent = text(palette.primary, 40, defaults.secondary)
    return {
      primary: base,
      secondary: accent,
      tertiary: text(palette.tertiary, 40, defaultTertiaryForBase(base)),
    }
  }
  const base = text(palette.primary, 40, defaults.primary)
  return {
    primary: base,
    secondary: text(palette.secondary, 40, defaults.secondary),
    tertiary: text(palette.tertiary, 40, defaultTertiaryForBase(base)),
  }
}

export function isSiteTemplateDocument(value: unknown): boolean {
  return isRecord(value) && value.schema_version === '1.0.0' && isRecord(value.landing)
}

export function normalizeSiteTemplate(value: unknown): InstanceConfig {
  const raw = isRecord(value) ? value : {}
  const landing = isRecord(raw.landing) ? raw.landing : {}
  const branding = isRecord(raw.branding) ? raw.branding : {}
  const paletteRaw = isRecord(branding.palette) ? branding.palette : {}
  const businessId = text(raw.business, 64, 'site')
  const sections = Array.isArray(landing.sections)
    ? landing.sections.flatMap((item) => {
        if (!isRecord(item)) return []
        const title = text(item.title, 60)
        const detail = text(item.body, 700)
        const meta = text(item.id, 32)
        return title && detail ? [{ title, detail, ...(meta ? { meta } : {}) }] : []
      })
    : []
  const cta = isRecord(landing.call_to_action) ? landing.call_to_action : {}
  const order = isRecord(raw.order) ? raw.order : null
  const payment = order && isRecord(order.payment) ? order.payment : null
  const item = order && isRecord(order.item) ? order.item : null

  const theme = readTheme(branding)
  const knownContact = businessId === 'lotus-ai-works' ? lotusContact : []

  return {
    appId: businessId,
    brandName: text(raw.name, 80, 'Lotus AI Works').replace(/ website$/i, ''),
    displayName: text(landing.headline, 80, text(raw.name, 80, defaultConfig.displayName)),
    subtitle: text(landing.subheadline, 120, defaultConfig.subtitle),
    palette: readPalette(
      paletteRaw.primary
        ? paletteRaw
        : ({ ...defaultConfig.palette } as Record<string, unknown>),
    ),
    ...(theme ? { theme } : {}),
    intro: text(landing.subheadline, 280, defaultConfig.intro),
    about: sections[0]?.detail ?? text(landing.subheadline, 700, defaultConfig.about),
    navigation: [
      { label: 'Offer', href: '#offerings' },
      { label: 'Order', href: '#shop' },
      { label: 'About', href: '#about' },
      { label: 'Contact', href: '#contact' },
    ],
    sections: { offerings: 'The offer', about: 'How it runs', contact: 'Contact' },
    highlights: sections.slice(0, 3).map((section) => ({
      label: labelFromId(section.meta ?? 'Fact'),
      value: section.title.slice(0, 40),
    })),
    offerings: sections,
    contact: knownContact,
    primaryAction: {
      label: text(cta.label, 32, 'Order now'),
      href: '#shop',
    },
    ...(order && item && payment
      ? {
          siteOrder: {
            item: {
              name: text(item.name, 120, 'Service'),
              description: text(item.description, 500, ''),
            },
            asks: Array.isArray(order.asks)
              ? order.asks.filter((ask): ask is string => typeof ask === 'string').slice(0, 5)
              : [],
            payment: {
              provider: 'stripe',
              mode: payment.mode === 'live' ? 'live' : 'test',
              amount_minor:
                typeof payment.amount_minor === 'number' ? payment.amount_minor : 100,
              currency: text(payment.currency, 3, 'usd'),
            },
          },
        }
      : {}),
    consentRequired: isRecord(raw.consent) ? raw.consent.ask_before_anything === true : false,
    analyticsEnabled: isRecord(raw.analytics) ? raw.analytics.after_consent_only === true : false,
  }
}

export function normalizeConfig(value: unknown): InstanceConfig {
  if (isSiteTemplateDocument(value)) {
    return normalizeSiteTemplate(value)
  }
  const raw = isRecord(value) ? value : {}
  const palette = isRecord(raw.palette) ? raw.palette : {}
  const sectionRaw = isRecord(raw.sections) ? raw.sections : {}
  const sections = {
    offerings: text(sectionRaw.offerings, 32, 'Offerings'),
    about: text(sectionRaw.about, 32, 'About'),
    contact: text(sectionRaw.contact, 32, 'Contact'),
  }
  const displayName = text(raw.displayName, 80, defaultConfig.displayName)
  const subtitle = text(raw.subtitle, 120, defaultConfig.subtitle)
  const intro = text(raw.intro, 280, subtitle)
  const navigation = readNav(raw.navigation)
  const action = isRecord(raw.primaryAction) ? raw.primaryAction : {}
  const actionHref = pageHref(action.href)

  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights.slice(0, 3).flatMap((item) => {
        if (!isRecord(item)) return []
        const label = text(item.label, 24)
        const fact = text(item.value, 40)
        return label && fact ? [{ label, value: fact }] : []
      })
    : []

  const offerings = Array.isArray(raw.offerings)
    ? raw.offerings.slice(0, 12).flatMap((item) => {
        if (!isRecord(item)) return []
        const title = text(item.title, 60)
        const detail = text(item.detail, 180)
        const meta = text(item.meta, 32)
        if (!title || !detail) return []
        return [{ title, detail, ...(meta ? { meta } : {}) }]
      })
    : []

  const contact = Array.isArray(raw.contact)
    ? raw.contact.slice(0, 6).flatMap((item) => {
        if (!isRecord(item)) return []
        const label = text(item.label, 24)
        const contactValue = text(item.value, 80)
        if (!label || !contactValue) return []
        const href = safeHref(item.href)
        return [{ label, value: contactValue, ...(href ? { href } : {}) }]
      })
    : []

  return {
    appId: text(raw.appId, 64, defaultConfig.appId),
    displayName,
    subtitle,
    palette: readPalette(palette),
    intro,
    about: text(raw.about, 700, intro),
    navigation: navigation.length
      ? navigation
      : [
          { label: sections.offerings, href: '#offerings' },
          { label: sections.about, href: '#about' },
          { label: sections.contact, href: '#contact' },
        ],
    sections,
    highlights,
    offerings,
    contact,
    primaryAction: {
      label: text(action.label, 32, 'Get in touch'),
      href: actionHref ?? '#contact',
    },
  }
}

export function readConfig(): InstanceConfig {
  const injected = (window as Window & { __SAFI_CONFIG__?: unknown }).__SAFI_CONFIG__
  if (injected === undefined) return defaultConfig
  return normalizeConfig(injected)
}

interface RGB {
  r: number
  g: number
  b: number
}

const NAMED: Record<string, RGB> = {
  black: { r: 0, g: 0, b: 0 },
  white: { r: 255, g: 255, b: 255 },
  navy: { r: 0, g: 0, b: 128 },
  green: { r: 34, g: 197, b: 94 },
  brown: { r: 107, g: 62, b: 38 },
  gray: { r: 128, g: 128, b: 128 },
  grey: { r: 128, g: 128, b: 128 },
  red: { r: 220, g: 38, b: 38 },
  pink: { r: 255, g: 105, b: 180 },
  lavender: { r: 230, g: 230, b: 250 },
}

function parseColor(input: string): RGB | null {
  const value = input.trim().toLowerCase()
  const hex = value.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/)
  if (hex) {
    const full = hex[1].length === 3 ? hex[1].split('').map((part) => part + part).join('') : hex[1]
    return {
      r: Number.parseInt(full.slice(0, 2), 16),
      g: Number.parseInt(full.slice(2, 4), 16),
      b: Number.parseInt(full.slice(4, 6), 16),
    }
  }
  const rgb = value.match(
    /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/,
  )
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) }
  }
  return NAMED[value] ?? null
}

function luminance(color: RGB): number {
  const channel = (part: number) => {
    const srgb = part / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)
}

function mix(base: RGB, target: RGB, amount: number): string {
  const blend = (from: number, to: number) => Math.round(from + (to - from) * amount)
  return `rgb(${blend(base.r, target.r)} ${blend(base.g, target.g)} ${blend(base.b, target.b)})`
}

function blendRgb(from: RGB, to: RGB, amount: number): RGB {
  const blend = (a: number, b: number) => Math.round(a + (b - a) * amount)
  return { r: blend(from.r, to.r), g: blend(from.g, to.g), b: blend(from.b, to.b) }
}

function rgba(color: RGB, alpha: number): string {
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`
}

export function themeVars(palette: Palette, theme?: ThemeTokens): CSSProperties {
  const base = parseColor(palette.primary) ?? { r: 243, g: 237, b: 228 }
  const accent = parseColor(palette.secondary) ?? { r: 91, g: 61, b: 245 }
  const ink =
    parseColor(palette.tertiary) ??
    parseColor(defaultTertiaryForBase(palette.primary)) ?? { r: 36, g: 27, b: 58 }
  const muted = blendRgb(ink, base, 0.42)
  const onAccent = luminance(accent) > 0.62 ? '#241B3A' : '#FFFDF8'
  const fontSans = theme?.fontSans ?? 'Figtree'
  const fontDisplay = theme?.fontDisplay ?? 'Sora'

  return {
    '--safi-primary': palette.secondary,
    '--safi-background': palette.primary,
    '--safi-on-background': palette.tertiary,
    '--safi-muted': `rgb(${muted.r} ${muted.g} ${muted.b})`,
    '--safi-on-primary': onAccent,
    '--safi-surface': '#fffdf8',
    '--safi-line': rgba(accent, 0.22),
    '--safi-tint': rgba(accent, 0.12),
    '--safi-header': rgba(base, 0.9),
    '--safi-radius': theme?.radius ?? '28px',
    '--safi-sans': `"${fontSans}", "Avenir Next", system-ui, sans-serif`,
    '--safi-display': `"${fontDisplay}", "Avenir Next", system-ui, sans-serif`,
  } as CSSProperties
}
