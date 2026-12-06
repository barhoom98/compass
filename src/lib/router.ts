import { useEffect, useState } from 'react'

/** توجيه بالـ hash: بيشتغل على GitHub Pages بدون إعدادات 404 */
export type Route = '/' | '/quiz' | '/report' | '/settings'
const ROUTES: Route[] = ['/', '/quiz', '/report', '/settings']

const current = (): Route => {
  const h = window.location.hash.replace(/^#/, '') || '/'
  return (ROUTES as string[]).includes(h) ? (h as Route) : '/'
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(current)
  useEffect(() => {
    const on = () => {
      setRoute(current())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const navigate = (r: Route) => {
  window.location.hash = r
}
