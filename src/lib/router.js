import { useCallback, useEffect, useState } from 'react'

const TABS = ['home', 'matches', 'stats', 'maps', 'new', 'live']
const read = () => {
  const h = window.location.hash.replace(/^#\/?/, '')
  return TABS.includes(h) ? h : 'home'
}

/** Hash-based tab routing so the browser back button works on mobile. */
export function useHashRoute() {
  const [tab, setTabState] = useState(read)
  useEffect(() => {
    const on = () => setTabState(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const setTab = useCallback((t) => {
    if (t === read()) return
    window.location.hash = t === 'home' ? '' : `/${t}`
  }, [])
  return [tab, setTab]
}
