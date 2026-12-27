import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'motion/react'
import { Bell, Globe, Inbox, LayoutDashboard, LogOut, Mail, Package, RefreshCw, Users, X } from 'lucide-react'
import type { SectionId, SiteEvent } from '../../lib/types'
import { useAdminData } from '../../lib/useAdminData'
import { useDemoData } from '../../demo/useDemoData'
import { Overview } from './Overview'
import { InboxPanel } from './InboxPanel'
import { EmployeesPanel } from './EmployeesPanel'
import { ProductsPanel } from './ProductsPanel'
import { MailPanel } from './MailPanel'
import { SitesPanel } from './SitesPanel'
import '../../styles/admin/tokens.css'
import '../../styles/admin/shell.css'

const NAV: { id: SectionId; label: string; icon: typeof Inbox }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'mail', label: 'Send email', icon: Mail },
  { id: 'sites', label: 'Websites', icon: Globe },
]
const TITLES: Record<SectionId, string> = {
  overview: 'Overview', inbox: 'Inbox', products: 'Products', employees: 'Employees', mail: 'Send email', sites: 'Connected websites',
}
const ease = [0.16, 1, 0.3, 1] as const

const useData = import.meta.env.VITE_DEMO_MODE === 'true' ? useDemoData : useAdminData

type Toast = { key: string; event: SiteEvent }

export function AdminShell({ email, onLogout }: { email: string; onLogout: () => void }) {
  const reduce = useReducedMotion()
  const [section, setSection] = useState<SectionId>(() => {
    const wanted = import.meta.env.VITE_DEMO_MODE === 'true' ? new URLSearchParams(window.location.search).get('section') : null
    return NAV.some(n => n.id === wanted) ? (wanted as SectionId) : 'overview'
  })
  const [mailTo, setMailTo] = useState('')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [bellOpen, setBellOpen] = useState(false)
  const [bellError, setBellError] = useState('')
  const bellRef = useRef<HTMLDivElement>(null)

  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 })

  const onIncoming = useCallback((event: SiteEvent) => {
    const key = `${event.id}-${Date.now()}`
    setToasts(list => [{ key, event }, ...list].slice(0, 3))
    window.setTimeout(() => setToasts(list => list.filter(t => t.key !== key)), 7000)
  }, [])
  const { events, sites, loading, notice, refresh, setStatus } = useData(onIncoming)

  const unread = useMemo(() => events.filter(e => e.status === 'new'), [events])
  const siteName = useCallback((id: string) => sites.find(s => s.id === id)?.name ?? 'Website', [sites])

  useEffect(() => {
    document.title = unread.length ? `(${unread.length}) EPC Admin` : 'EPC Admin'
    return () => { document.title = 'EPC Group | Nine Companies. One Standard.' }
  }, [unread.length])

  useEffect(() => {
    if (!bellOpen) return
    const onDown = (e: MouseEvent) => { if (!bellRef.current?.contains(e.target as Node)) setBellOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setBellOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [bellOpen])

  const go = (id: SectionId) => { setSection(id); setBellOpen(false); window.scrollTo({ top: 0 }) }
  const composeTo = (to: string) => { setMailTo(to); go('mail') }
  // Opening Send email from the navigation starts blank; only Reply/Email actions prefill a recipient.
  const navigate = (id: SectionId) => { if (id === 'mail') setMailTo(''); go(id) }
  const markAllSeen = async () => {
    setBellError('')
    try { await setStatus(unread.map(e => e.id), 'seen') } catch (err) { setBellError(err instanceof Error ? err.message : 'Could not update messages.') }
  }

  return (
    <div className="ax ax-shell">
      <motion.div className="ax-progress" style={{ scaleX: reduce ? 0 : progress }} aria-hidden="true" />

      <aside className="ax-side" aria-label="Admin navigation">
        <a className="ax-side__brand" href="/" aria-label="EPC Group public site">
          <img src="/images/epc-logo.png" alt="EPC Group" />
          <span>Admin</span>
        </a>
        <nav className="ax-side__nav">
          {NAV.map(item => {
            const Icon = item.icon
            const active = section === item.id
            return (
              <button key={item.id} type="button" className={`ax-nav ${active ? 'is-active' : ''}`} onClick={() => navigate(item.id)} aria-current={active ? 'page' : undefined}>
                {active && <motion.span layoutId="ax-nav-pill" className="ax-nav__pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                <Icon size={18} strokeWidth={1.75} />
                <span>{item.label}</span>
                {item.id === 'inbox' && unread.length > 0 && <span className="ax-nav__count ax-num">{unread.length > 99 ? '99+' : unread.length}</span>}
              </button>
            )
          })}
        </nav>
        <div className="ax-side__foot">
          <span className="ax-side__who" title={email}>{email}</span>
          <button type="button" className="ax-btn" onClick={onLogout}><LogOut size={16} strokeWidth={1.75} /> Sign out</button>
        </div>
      </aside>

      <div className="ax-main">
        <header className="ax-top">
          <div>
            <p className="ax-top__crumb">EPC Group</p>
            <h1 className="ax-top__title">{TITLES[section]}</h1>
          </div>
          <div className="ax-top__actions">
            <button type="button" className="ax-icon-btn" onClick={() => void refresh()} disabled={loading} aria-label="Refresh data">
              <RefreshCw size={18} strokeWidth={1.75} className={loading ? 'ax-spin' : ''} />
            </button>
            <div className="ax-bell" ref={bellRef}>
              <button type="button" className="ax-icon-btn" onClick={() => setBellOpen(o => !o)} aria-label={`Notifications, ${unread.length} new`} aria-expanded={bellOpen}>
                <Bell size={18} strokeWidth={1.75} />
                <AnimatePresence>
                  {unread.length > 0 && (
                    <motion.span key={unread.length} className="ax-bell__badge ax-num" initial={reduce ? false : { scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }}>
                      {unread.length > 99 ? '99+' : unread.length}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
              <AnimatePresence>
                {bellOpen && (
                  <motion.div className="ax-pop" role="dialog" aria-label="Recent notifications" initial={reduce ? false : { opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.2, ease }}>
                    <div className="ax-pop__head">
                      <strong>Notifications</strong>
                      {unread.length > 0 && <button type="button" className="ax-link" onClick={() => void markAllSeen()}>Mark all seen</button>}
                    </div>
                    {bellError && <p className="ax-error" role="alert">{bellError}</p>}
                    {unread.length === 0 ? <p className="ax-pop__empty">You are all caught up.</p> : (
                      <ul className="ax-pop__list">
                        {unread.slice(0, 6).map(e => (
                          <li key={e.id}>
                            <button type="button" onClick={() => go('inbox')}>
                              <span className="ax-pop__title">{e.title}</span>
                              <span className="ax-pop__meta">{siteName(e.site_id)} - {timeAgo(e.created_at)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <button type="button" className="ax-pop__all" onClick={() => go('inbox')}>Open inbox</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {notice && <p className="ax-error ax-notice" role="alert">{notice}</p>}

        <main className="ax-content">
          <AnimatePresence mode="wait">
            <motion.div key={section} initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.28, ease }}>
              {section === 'overview' && <Overview events={events} sites={sites} loading={loading} onOpenInbox={() => go('inbox')} />}
              {section === 'inbox' && <InboxPanel events={events} sites={sites} loading={loading} setStatus={setStatus} onReply={composeTo} />}
              {section === 'products' && <ProductsPanel sites={sites} onSitesChanged={() => void refresh()} />}
              {section === 'employees' && <EmployeesPanel sites={sites} onEmail={composeTo} />}
              {section === 'mail' && <MailPanel initialTo={mailTo} />}
              {section === 'sites' && <SitesPanel sites={sites} onChanged={() => void refresh()} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <nav className="ax-tabbar" aria-label="Admin navigation (mobile)">
        {NAV.map(item => {
          const Icon = item.icon
          return (
            <button key={item.id} type="button" className={section === item.id ? 'is-active' : ''} onClick={() => navigate(item.id)} aria-label={item.label}>
              <Icon size={20} strokeWidth={1.75} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          )
        })}
      </nav>

      <div className="ax-toasts" aria-live="polite">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.key} layout className="ax-toast" initial={reduce ? false : { opacity: 0, x: 40, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }} transition={{ type: 'spring', stiffness: 340, damping: 28 }}>
              <button type="button" className="ax-toast__body" onClick={() => { go('inbox'); setToasts(l => l.filter(x => x.key !== t.key)) }}>
                <span className="ax-toast__kicker">New from {siteName(t.event.site_id)}</span>
                <span className="ax-toast__title">{t.event.title}</span>
              </button>
              <button type="button" className="ax-toast__x" aria-label="Dismiss" onClick={() => setToasts(l => l.filter(x => x.key !== t.key))}><X size={16} strokeWidth={1.75} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function timeAgo(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default AdminShell
