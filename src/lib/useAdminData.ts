import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'
import type { EventStatus, Site, SiteEvent } from './types'

/** The public website contact form writes to contact_submissions. It is surfaced as a built-in "site". */
export const WEBSITE_SITE_ID = 'epc-website-form'
const websiteSite: Site = {
  id: WEBSITE_SITE_ID, name: 'EPC website form', slug: 'epc-website', domain: null,
  key_prefix: 'built-in', active: true, modules: [], last_seen_at: null, created_at: new Date(0).toISOString(),
}

type ContactRow = {
  id: string; name: string; company: string | null; email: string; phone: string | null
  message: string; status: 'new' | 'read' | 'responded' | 'archived'; created_at: string
}

const contactToEvent = (c: ContactRow): SiteEvent => ({
  id: c.id, site_id: WEBSITE_SITE_ID, type: 'contact', title: `Enquiry from ${c.name}`,
  body: c.message, from_name: c.name, from_email: c.email,
  payload: { company: c.company, phone: c.phone },
  status: c.status === 'new' ? 'new' : c.status === 'read' ? 'seen' : 'done',
  created_at: c.created_at,
})
const toContactStatus = (s: EventStatus) => (s === 'new' ? 'new' : s === 'seen' ? 'read' : 'responded')

export function useAdminData(onIncoming?: (event: SiteEvent) => void) {
  const [events, setEvents] = useState<SiteEvent[]>([])
  const [sites, setSites] = useState<Site[]>([websiteSite])
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const incomingRef = useRef(onIncoming)
  incomingRef.current = onIncoming
  // Ids already known to the feed. Decided synchronously, so a new arrival always raises exactly one toast.
  const seenIds = useRef(new Set<string>())

  const load = useCallback(async () => {
    if (!supabase) { setNotice('Supabase is not configured.'); setLoading(false); return }
    setLoading(true)
    setNotice('')
    const [siteRes, eventRes, contactRes] = await Promise.all([
      supabase.from('sites').select('id,name,slug,domain,key_prefix,active,modules,last_seen_at,created_at').order('created_at'),
      supabase.from('events').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('contact_submissions').select('id,name,company,email,phone,message,status,created_at').order('created_at', { ascending: false }).limit(500),
    ])
    if (siteRes.error || eventRes.error) {
      setNotice('Connected-site tables are missing or blocked. Run supabase/admin_schema.sql, then refresh.')
    }
    const contacts = (contactRes.data ?? []) as ContactRow[]
    const latestContact = contacts[0]?.created_at ?? null
    setSites([{ ...websiteSite, last_seen_at: latestContact }, ...((siteRes.data ?? []) as Site[])])
    const merged = [...((eventRes.data ?? []) as SiteEvent[]), ...contacts.map(contactToEvent)]
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
    merged.forEach(e => seenIds.current.add(e.id))
    setEvents(merged)
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  // Live feed: new rows push a toast and a bell notification without a reload.
  useEffect(() => {
    if (!supabase) return
    const add = (ev: SiteEvent) => {
      if (seenIds.current.has(ev.id)) return
      seenIds.current.add(ev.id)
      setEvents(prev => (prev.some(e => e.id === ev.id) ? prev : [ev, ...prev]))
      incomingRef.current?.(ev)
    }
    const patch = (id: string, status: EventStatus) =>
      setEvents(prev => prev.map(e => (e.id === id ? { ...e, status } : e)))
    const channel = supabase.channel('admin-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'events' }, p => {
        const ev = p.new as SiteEvent
        add(ev)
        setSites(prev => prev.some(s => s.id === ev.site_id) ? prev.map(s => s.id === ev.site_id ? { ...s, last_seen_at: ev.created_at } : s) : prev)
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'events' }, p => patch((p.new as SiteEvent).id, (p.new as SiteEvent).status))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_submissions' }, p => add(contactToEvent(p.new as ContactRow)))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'contact_submissions' }, p => patch((p.new as ContactRow).id, contactToEvent(p.new as ContactRow).status))
      .subscribe()
    return () => { void supabase?.removeChannel(channel) }
  }, [])

  const setStatus = useCallback(async (ids: string[], status: EventStatus) => {
    if (!supabase || ids.length === 0) return
    const priorStatus = new Map(events.filter(e => ids.includes(e.id)).map(e => [e.id, e.status] as const))
    setEvents(prev => prev.map(e => (ids.includes(e.id) ? { ...e, status } : e)))
    const contactIds = events.filter(e => ids.includes(e.id) && e.site_id === WEBSITE_SITE_ID).map(e => e.id)
    const eventIds = ids.filter(id => !contactIds.includes(id))
    const [contactRes, eventRes] = await Promise.all([
      contactIds.length ? supabase.from('contact_submissions').update({ status: toContactStatus(status) }).in('id', contactIds) : null,
      eventIds.length ? supabase.from('events').update({ status }).in('id', eventIds) : null,
    ])
    // Roll back only the rows whose own write failed, so overlapping changes to other rows are kept.
    const failed = new Set([
      ...(contactRes?.error ? contactIds : []),
      ...(eventRes?.error ? eventIds : []),
    ])
    if (failed.size > 0) {
      setEvents(prev => prev.map(e => (failed.has(e.id) ? { ...e, status: priorStatus.get(e.id) ?? e.status } : e)))
      throw new Error('Status could not be updated. Please try again.')
    }
  }, [events])

  return { events, sites, loading, notice, refresh: load, setStatus }
}
