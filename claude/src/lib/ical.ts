export type UrlCheck = 'ok' | 'invalid' | 'notHttps' | 'badPort' | 'privateHost'

/** First-line form check only. The real rule (resolved IP, redirects) must live in the backend. */
export function checkIcalUrl(raw: string): UrlCheck {
  let url: URL
  try {
    url = new URL(raw.trim())
  } catch {
    return 'invalid'
  }
  if (url.protocol !== 'https:') return 'notHttps'
  if (url.port) return 'badPort'
  const h = url.hostname
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.startsWith('[')) return 'privateHost'
  if (/^(0|10|127)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h))
    return 'privateHost'
  return 'ok'
}

/** Keeps only the host: the path and query are the secret. */
export const maskIcalUrl = (raw: string) => `https://${new URL(raw.trim()).hostname}/••••••••••••`
