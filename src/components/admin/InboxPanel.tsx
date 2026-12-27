import { useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, Mail, Search } from 'lucide-react'
import type { EventStatus, Site, SiteEvent } from '../../lib/types'
import { timeAgo } from './AdminShell'

const STATUSES: { id: EventStatus | 'all'; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'new', label: 'New' }, { id: 'seen', label: 'Seen' }, { id: 'done', label: 'Done' },
]
const fmt = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const ease = [0.16, 1, 0.3, 1] as const

type Props = {
  events: SiteEvent[]
  sites: Site[]
  loading: boolean
  setStatus: (ids: string[], status: EventStatus) => Promise<void>
  onReply: (email: string) => void
}

export function InboxPanel({ events, sites, loading, setStatus, onReply }: Props) {
  const reduce = useReducedMotion()
  const [query, setQuery] = useState('')
  const [status, setFilter] = useState<EventStatus | 'all'>('all')
  const [siteId, setSiteId] = useState('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const siteName = (id: string) => sites.find(s => s.id === id)?.name ?? 'Website'
  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return events.filter(e => {
      if (status !== 'all' && e.status !== status) return false
      if (siteId !== 'all' && e.site_id !== siteId) return false
      return !term || [e.title, e.body, e.from_name, e.from_email].some(v => v?.toLowerCase().includes(term))
    })
  }, [events, query, status, siteId])
  const selected = events.find(e => e.id === selectedId) ?? null

  async function change(ids: string[], next: EventStatus) {
    setBusy(true); setError('')
    try { await setStatus(ids, next) } catch (e) { setError(e instanceof Error ? e.message : 'Update failed.') }
    setBusy(false)
  }
  function open(e: SiteEvent) {
    setSelectedId(e.id)
    if (e.status === 'new') void change([e.id], 'seen')
  }
  const payloadEntries = selected ? Object.entries(selected.payload ?? {}).filter(([, v]) => v !== null && v !== '') : []

  return (
    <div className="ax-inbox">
      <div className="ax-inbox__tools">
        <label className="ax-inbox__search">
          <Search size={17} strokeWidth={1.75} />
          <span className="sr-only">Search messages</span>
          <input className="ax-input" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, email or message" />
        </label>
        <div className="ax-seg" role="group" aria-label="Filter by status">
          {STATUSES.map(s => (
            <button key={s.id} type="button" className={status === s.id ? 'is-active' : ''} onClick={() => setFilter(s.id)} aria-pressed={status === s.id}>
              {status === s.id && <motion.span layoutId="ax-seg-pill" className="ax-seg__pill" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span>{s.label}</span>
            </button>
          ))}
        </div>
        <label className="ax-inbox__site">
          <span className="sr-only">Filter by website</span>
          <select className="ax-select" value={siteId} onChange={e => setSiteId(e.target.value)}>
            <option value="all">All websites</option>
            {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="ax-error" role="alert">{error}</p>}

      <div className={`ax-inbox__grid ${selected ? 'has-selection' : ''}`}>
        <section className="ax-inbox__list ax-card" aria-label="Messages">
          <div className="ax-inbox__count">
            <span>{loading ? 'Loading messages' : `${visible.length} ${visible.length === 1 ? 'message' : 'messages'}`}</span>
            {visible.some(v => v.status === 'new') && (
              <button type="button" className="ax-link" disabled={busy} onClick={() => void change(visible.filter(v => v.status === 'new').map(v => v.id), 'seen')}>Mark visible as seen</button>
            )}
          </div>
          {loading && Array.from({ length: 5 }).map((_, i) => <div key={i} className="ax-skeleton ax-inbox__sk" />)}
          {!loading && visible.length === 0 && (
            <div className="ax-empty">
              <p><strong>{events.length === 0 ? 'No messages yet' : 'Nothing matches those filters'}</strong></p>
              <p>{events.length === 0 ? 'Messages from connected websites appear here the moment they arrive. Add a site in Websites to get started.' : 'Try clearing the search or choosing All.'}</p>
            </div>
          )}
          <ul>
            {visible.map((e, i) => (
              <motion.li key={e.id} initial={reduce ? false : { opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.04, ease }}>
                <button type="button" className={`ax-row ${e.id === selectedId ? 'is-active' : ''} ${e.status === 'new' ? 'is-new' : ''}`} onClick={() => open(e)} aria-pressed={e.id === selectedId}>
                  <span className="ax-row__top"><strong>{e.from_name || e.title}</strong><time dateTime={e.created_at}>{timeAgo(e.created_at)}</time></span>
                  <span className="ax-row__site">{siteName(e.site_id)} - {e.type}</span>
                  <span className="ax-row__preview">{e.body || e.title}</span>
                </button>
              </motion.li>
            ))}
          </ul>
        </section>

        <section className="ax-inbox__detail ax-card" aria-label="Selected message">
          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div key={selected.id} initial={reduce ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }}>
                <button type="button" className="ax-btn ax-inbox__back" onClick={() => setSelectedId(null)}><ArrowLeft size={16} strokeWidth={1.75} /> All messages</button>
                <p className="ax-detail__kicker">{siteName(selected.site_id)} - {selected.type} - {fmt.format(new Date(selected.created_at))}</p>
                <h2 className="ax-detail__title">{selected.title}</h2>
                {(selected.from_name || selected.from_email) && (
                  <p className="ax-detail__from">{selected.from_name}{selected.from_name && selected.from_email ? ' ' : ''}{selected.from_email && <a href={`mailto:${selected.from_email}`}>{selected.from_email}</a>}</p>
                )}
                {selected.body && <p className="ax-detail__body">{selected.body}</p>}
                {payloadEntries.length > 0 && (
                  <dl className="ax-detail__meta">
                    {payloadEntries.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd></div>)}
                  </dl>
                )}
                <div className="ax-detail__actions">
                  {selected.from_email && <button type="button" className="ax-btn ax-btn--primary" onClick={() => onReply(selected.from_email!)}><Mail size={16} strokeWidth={1.75} /> Reply by email</button>}
                  {(['new', 'seen', 'done'] as EventStatus[]).map(s => (
                    <button key={s} type="button" className={`ax-btn ${selected.status === s ? 'is-on' : ''}`} disabled={busy || selected.status === s} onClick={() => void change([selected.id], s)}>
                      {s === 'new' ? 'Mark new' : s === 'seen' ? 'Mark seen' : 'Mark done'}
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div key="none" className="ax-empty ax-empty--detail" initial={false}>
                <p><strong>Select a message</strong></p>
                <p>Read it in full, reply by email, and track whether it is handled.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  )
}

export default InboxPanel
