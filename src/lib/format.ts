const gbp = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPrice(value: number | null | undefined): string | null {
  if (value === null || value === undefined) return null
  if (value === 0) return 'Free'
  return gbp.format(value)
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** "just now", "12m", "3h", "5d", then a date. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  const seconds = Math.round((Date.now() - then) / 1000)

  if (seconds < 60) return 'just now'

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`

  return formatDate(iso)
}

/** "in 3 days", "in 4 hours", "expired". */
export function timeUntil(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now()
  if (diff <= 0) return 'Expired'

  const minutes = Math.round(diff / 60000)
  if (minutes < 60) return `Ends in ${minutes}m`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `Ends in ${hours}h`

  const days = Math.round(hours / 24)
  return `Ends in ${days}d`
}

export function calculateDiscount(
  price: number | null,
  originalPrice: number | null,
): number | null {
  if (price === null || originalPrice === null) return null
  if (!Number.isFinite(price) || !Number.isFinite(originalPrice)) return null
  if (originalPrice <= 0 || originalPrice < price) return null

  return Math.round(((originalPrice - price) / originalPrice) * 100)
}

/** Parses a price input, returning null for an empty field. */
export function parsePrice(input: string): number | null {
  const trimmed = input.trim().replace(/^£/, '')
  if (trimmed === '') return null

  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) return null

  return Math.round(value * 100) / 100
}

/** Only http(s) links are rendered, so a post cannot smuggle in a javascript: URL. */
export function safeExternalUrl(url: string | null): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.toString()
  } catch {
    return null
  }
}

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return 'link'
  }
}

/** PostgREST treats these as syntax inside or() filters, so strip them. */
export function sanitiseSearchTerm(term: string): string {
  return term.replace(/[,()%\\]/g, ' ').trim()
}

export function classNames(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(' ')
}
