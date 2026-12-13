import { useSyncExternalStore } from 'react'

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}
/** '#/calendar/month/2026-12-13' -> ['calendar', 'month', '2026-12-13'] */
export const useRoute = () =>
  useSyncExternalStore(subscribe, () => window.location.hash).replace(/^#\/?/, '').split('/').filter(Boolean)

export const go = (path: string) => { window.location.hash = `#/${path}` }

const query = window.matchMedia('(max-width: 800px)')
const subscribeQuery = (cb: () => void) => {
  query.addEventListener('change', cb)
  return () => query.removeEventListener('change', cb)
}
export const useIsMobile = () => useSyncExternalStore(subscribeQuery, () => query.matches)
