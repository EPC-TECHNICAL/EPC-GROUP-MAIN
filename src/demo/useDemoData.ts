import { useCallback, useEffect, useRef, useState } from 'react'
import type { EventStatus, Site, SiteEvent } from '../lib/types'

type Seed = typeof import('./seed')

/** Same shape as useAdminData, but fed by seed data plus a simulated live feed so the bell and toasts can be demonstrated. */
export function useDemoData(onIncoming?: (event: SiteEvent) => void) {
  const [events, setEvents] = useState<SiteEvent[]>([])
  const [sites, setSites] = useState<Site[]>([])
  const [loading, setLoading] = useState(true)
  const incomingRef = useRef(onIncoming)
  incomingRef.current = onIncoming
  const seedRef = useRef<Seed | null>(null)
  const idx = useRef(0)

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = []
    let loop: ReturnType<typeof setInterval> | undefined
    let alive = true
    import('./seed').then(seed => {
      if (!alive) return
      seedRef.current = seed
      setEvents(seed.demoEvents)
      setSites(seed.demoSites)
      timers.push(setTimeout(() => setLoading(false), 700))
      const push = () => {
        const tpl = seed.demoLive[idx.current % seed.demoLive.length]
        idx.current += 1
        const ev: SiteEvent = { ...tpl, id: `live-${Date.now()}`, status: 'new', created_at: new Date().toISOString() }
        setEvents(prev => [ev, ...prev])
        setSites(prev => prev.map(s => (s.id === ev.site_id ? { ...s, last_seen_at: ev.created_at } : s)))
        incomingRef.current?.(ev)
      }
      timers.push(setTimeout(push, 7000))
      loop = setInterval(push, 30000)
    })
    return () => { alive = false; timers.forEach(clearTimeout); if (loop) clearInterval(loop) }
  }, [])

  const refresh = useCallback(async () => {
    setLoading(true)
    await new Promise(r => setTimeout(r, 600))
    if (seedRef.current) setSites([...seedRef.current.demoSites])
    setLoading(false)
  }, [])
  const setStatus = useCallback(async (ids: string[], status: EventStatus) => {
    setEvents(prev => prev.map(e => (ids.includes(e.id) ? { ...e, status } : e)))
  }, [])

  return { events, sites, loading, notice: '', refresh, setStatus }
}
