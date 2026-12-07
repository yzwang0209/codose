/** 40 行 hash 路由：静态托管零配置，GitHub Pages 子路径也能用 */
import { useEffect, useState } from 'react'

export type Route = 'today' | 'meds' | 'week' | 'about'

const ROUTES: Route[] = ['today', 'meds', 'week', 'about']

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].trim()
  if (!clean) return 'today'
  return (ROUTES as string[]).includes(clean) ? (clean as Route) : 'today'
}

/** 页内锚点（#rules 之类）不是路由，不应触发页面切换 */
export function isRouteHash(hash: string): boolean {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].trim()
  return clean === '' || (ROUTES as string[]).includes(clean)
}

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => {
      if (isRouteHash(window.location.hash)) setRoute(parseHash(window.location.hash))
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = (r: Route) => {
    if (parseHash(window.location.hash) === r) return
    window.location.hash = r === 'today' ? '#/' : `#/${r}`
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return [route, navigate]
}

export const ROUTE_PATH: Record<Route, string> = {
  today: '#/',
  meds: '#/meds',
  week: '#/week',
  about: '#/about',
}
