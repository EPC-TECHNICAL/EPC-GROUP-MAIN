import { useEffect, useMemo, useRef, useState, type JSX, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type Variants,
} from 'motion/react'
import { Activity, ChartPie, CircleCheck, Globe, Inbox, Plug } from 'lucide-react'
import type { EventType, Site, SiteEvent } from '../../lib/types'
import '../../styles/admin/overview.css'

export type OverviewProps = {
  events: SiteEvent[]
  sites: Site[]
  loading: boolean
  onOpenInbox: () => void
}

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const DAY_MS = 86_400_000
const ICON = { size: 16, strokeWidth: 1.75 } as const

const nf = new Intl.NumberFormat()
const dayFmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const dayLongFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

const TYPE_LABEL: Record<EventType, string> = {
  contact: 'Contact',
  query: 'Query',
  order: 'Order',
  signup: 'Sign-up',
  alert: 'Alert',
  other: 'Other',
}
const TYPE_ORDER: EventType[] = ['contact', 'query', 'order', 'signup', 'alert', 'other']
const STATUS_LABEL = { new: 'New', seen: 'Seen', done: 'Done' } as const
/** Accent tints for donut segments. One hue, stepped opacity, so every segment stays on-brand. */
const SEG_TINTS = [1, 0.72, 0.52, 0.38, 0.27, 0.18]

/* ---------- motion variants (transform and opacity only) ---------- */

const CELL: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
}
const ITEM: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
}
const ROW: Variants = {
  hidden: { opacity: 0, x: -14 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } },
}
const LIST: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } },
}
const BAR: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.9, ease: EASE } },
}
const LINE: Variants = {
  hidden: { pathLength: 0 },
  show: { pathLength: 1, transition: { duration: 1.4, ease: EASE, delay: 0.15 } },
}
const AREA: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1, ease: EASE, delay: 0.5 } },
}

/** Returns motion props only when motion is allowed. Under reduced motion the element renders its final state. */
function variantsFor(reduce: boolean, variants: Variants) {
  return reduce ? {} : { variants }
}

/* ---------- helpers ---------- */

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type Day = { key: string; date: Date; count: number }

/** Fourteen local-calendar days ending today, with event counts. */
function buildSeries(events: SiteEvent[], now: number): Day[] {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - 13)
  const days: Day[] = []
  for (let i = 0; i < 14; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push({ key: dayKey(d), date: d, count: 0 })
  }
  const index = new Map(days.map((d, i) => [d.key, i]))
  for (const e of events) {
    const t = Date.parse(e.created_at)
    if (!Number.isFinite(t)) continue
    const i = index.get(dayKey(new Date(t)))
    if (i !== undefined) days[i].count++
  }
  return days
}

function relativeTime(iso: string, now: number): string {
  const diff = now - Date.parse(iso)
  if (!Number.isFinite(diff)) return ''
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${nf.format(minutes)}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 48) return `${nf.format(hours)}h ago`
  return `${nf.format(Math.floor(hours / 24))}d ago`
}

type SiteState = 'live' | 'stale' | 'inactive'

/** live = active and seen within 24h, stale = active but not seen in 24h (or never), inactive = switched off. */
function siteState(site: Site, now: number): SiteState {
  if (!site.active) return 'inactive'
  const seen = site.last_seen_at ? Date.parse(site.last_seen_at) : NaN
  return Number.isFinite(seen) && now - seen <= DAY_MS ? 'live' : 'stale'
}

const STATE_RANK: Record<SiteState, number> = { live: 0, stale: 1, inactive: 2 }
const STATE_LABEL: Record<SiteState, string> = { live: 'Live', stale: 'Stale', inactive: 'Inactive' }

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n))
}

/* ---------- count-up number ---------- */

function CountUp({
  value,
  reduce,
  format = (n: number) => nf.format(n),
}: {
  value: number
  reduce: boolean
  format?: (n: number) => string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const mv = useMotionValue(reduce ? value : 0)
  const text = useTransform(mv, (v) => format(Math.round(v)))

  useEffect(() => {
    if (reduce) {
      mv.set(value)
      return
    }
    if (!inView) return
    const controls = animate(mv, value, { duration: 1.4, ease: EASE })
    return () => controls.stop()
  }, [inView, value, reduce, mv])

  return (
    <motion.span ref={ref} className="ov-count ax-num">
      {text}
    </motion.span>
  )
}

/* ---------- shared cell and box shell ---------- */

function Cell({
  cls,
  reduce,
  children,
}: {
  cls: string
  reduce: boolean
  children: ReactNode
}) {
  const reveal = reduce ? {} : { initial: 'hidden', whileInView: 'show', viewport: { once: true, amount: 0.3 } }
  return (
    <motion.div className={`ov-cell ${cls}`} {...reveal} {...variantsFor(reduce, CELL)}>
      {children}
    </motion.div>
  )
}

function Head({ id, icon, title, meta }: { id: string; icon: ReactNode; title: string; meta?: ReactNode }) {
  return (
    <header className="ov-head">
      <span aria-hidden="true">{icon}</span>
      <h2 id={id}>{title}</h2>
      {meta !== undefined && <span className="ov-meta">{meta}</span>}
    </header>
  )
}

/* ---------- box 1: new messages ---------- */

function NewMessagesBox({ count, siteCount, reduce }: { count: number; siteCount: number; reduce: boolean }) {
  const id = 'ov-new-title'
  return (
    <Cell cls="ov-cell--new" reduce={reduce}>
      <section className="ov-box ov-box--new" aria-labelledby={id}>
        <img className="ov-photo" src="/images/farm-landscape.jpg" alt="" aria-hidden="true" loading="lazy" decoding="async" />
        <span className="ov-photo-shade" aria-hidden="true" />
        <Head id={id} icon={<Inbox {...ICON} />} title="New messages" />
        <motion.p className="ov-big" {...variantsFor(reduce, ITEM)}>
          <CountUp value={count} reduce={reduce} />
        </motion.p>
        <motion.p className="ov-sub" {...variantsFor(reduce, ITEM)}>
          {count > 0
            ? `${count === 1 ? 'One event' : `${nf.format(count)} events`} waiting for a first look across ${nf.format(siteCount)} ${siteCount === 1 ? 'site' : 'sites'}.`
            : 'Inbox is clear. New contact forms, queries and alerts show up here as sites send them.'}
        </motion.p>
      </section>
    </Cell>
  )
}

/* ---------- box 2: last 14 days line chart ---------- */

const W = 640
const H = 200
const PL = 12
const PR = 12
const PT = 14
const PB = 10
const INNER_W = W - PL - PR
const INNER_H = H - PT - PB

function TrendBox({ days, reduce }: { days: Day[]; reduce: boolean }) {
  const id = 'ov-trend-title'
  const n = days.length
  const total = days.reduce((s, d) => s + d.count, 0)
  const max = Math.max(1, ...days.map((d) => d.count))
  const peak = days.reduce((best, d) => (d.count > best.count ? d : best), days[0])

  const xAt = (i: number) => PL + (i * INNER_W) / (n - 1)
  const yAt = (c: number) => PT + INNER_H * (1 - c / max)
  const linePath = days.map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)} ${yAt(d.count).toFixed(2)}`).join(' ')
  const baseY = PT + INNER_H
  const areaPath = `${linePath} L${xAt(n - 1).toFixed(2)} ${baseY} L${xAt(0).toFixed(2)} ${baseY} Z`

  const svgRef = useRef<SVGSVGElement>(null)
  const pointerX = useMotionValue(-1)
  const [hover, setHover] = useState<number | null>(null)

  const nearest = (v: number) => clamp(Math.round(((v - PL) * (n - 1)) / INNER_W), 0, n - 1)

  // Pointer position lives in a motion value. React state only changes when the hovered day changes (at most 14 times).
  useMotionValueEvent(pointerX, 'change', (v) => {
    const next = v < 0 ? null : nearest(v)
    setHover((prev) => (prev === next ? prev : next))
  })
  const crossX = useTransform(pointerX, (v) => xAt(v < 0 ? 0 : nearest(v)))

  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const el = svgRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0) return
    pointerX.set(((e.clientX - rect.left) / rect.width) * W)
  }

  const summary =
    total === 0
      ? 'Line chart of events per day over the last 14 days. No events in this period.'
      : `Line chart of events per day over the last 14 days. ${nf.format(total)} events in total. Busiest day ${dayLongFmt.format(peak.date)} with ${nf.format(peak.count)}.`

  const hovered = hover !== null ? days[hover] : null

  return (
    <Cell cls="ov-cell--trend" reduce={reduce}>
      <section className="ov-box ov-box--trend" aria-labelledby={id}>
        <Head id={id} icon={<Activity {...ICON} />} title="Last 14 days" meta={`${nf.format(total)} total`} />
        <div className="ov-chart">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="ov-trend-svg"
            role="img"
            aria-label={summary}
            onPointerMove={onMove}
            onPointerLeave={() => pointerX.set(-1)}
          >
            <line className="ov-grid-line" x1={PL} x2={W - PR} y1={PT} y2={PT} />
            <line className="ov-grid-line" x1={PL} x2={W - PR} y1={baseY} y2={baseY} />
            <motion.path className="ov-area" d={areaPath} {...variantsFor(reduce, AREA)} />
            <motion.path
              className="ov-line"
              d={linePath}
              pathLength={1}
              {...variantsFor(reduce, LINE)}
            />
            {hovered && hover !== null && (
              <>
                <motion.line
                  className="ov-cross"
                  x1={0}
                  x2={0}
                  y1={PT}
                  y2={baseY}
                  style={{ x: crossX }}
                />
                <circle className="ov-dot" cx={xAt(hover)} cy={yAt(hovered.count)} r={4.5} />
              </>
            )}
          </svg>
          {hovered && hover !== null && (
            <div className="ov-tip" style={{ left: `${(xAt(hover) / W) * 100}%` }} aria-hidden="true">
              <strong>{dayLongFmt.format(hovered.date)}</strong>
              <span className="ax-num">{nf.format(hovered.count)} {hovered.count === 1 ? 'event' : 'events'}</span>
            </div>
          )}
        </div>
        <div className="ov-xaxis" aria-hidden="true">
          <span>{dayFmt.format(days[0].date)}</span>
          <span>{dayFmt.format(days[Math.floor((n - 1) / 2)].date)}</span>
          <span>{dayFmt.format(days[n - 1].date)}</span>
        </div>
        <p className="ov-sub ov-sub--tight">
          {total === 0
            ? 'No events in the last 14 days yet. The line fills in as events arrive.'
            : `Peak of ${nf.format(peak.count)} on ${dayLongFmt.format(peak.date)}.`}
        </p>
        <ul className="sr-only">
          {days.map((d) => (
            <li key={d.key}>
              {dayLongFmt.format(d.date)}: {nf.format(d.count)} {d.count === 1 ? 'event' : 'events'}
            </li>
          ))}
        </ul>
      </section>
    </Cell>
  )
}

/* ---------- box 3: by website bars ---------- */

function WebsiteBox({
  rows,
  reduce,
}: {
  rows: { id: string; name: string; count: number }[]
  reduce: boolean
}) {
  const id = 'ov-web-title'
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <Cell cls="ov-cell--web" reduce={reduce}>
      <section className="ov-box" aria-labelledby={id}>
        <Head id={id} icon={<Globe {...ICON} />} title="By website" />
        {rows.length === 0 ? (
          <p className="ov-empty">Add a site in the Sites section to see events broken down by website.</p>
        ) : (
          <motion.ul className="ov-list" {...variantsFor(reduce, LIST)}>
            {rows.map((r) => (
              <motion.li key={r.id} {...variantsFor(reduce, ITEM)}>
                <div className="ov-row-top">
                  <span>{r.name}</span>
                  <span className="ax-num">{nf.format(r.count)}</span>
                </div>
                <div className="ov-track" role="presentation">
                  <motion.div
                    className="ov-bar"
                    style={{ width: `${(r.count / max) * 100}%` }}
                    {...variantsFor(reduce, BAR)}
                  />
                </div>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>
    </Cell>
  )
}

/* ---------- box 4: connected sites ---------- */

function SitesBox({
  rows,
  now,
  reduce,
}: {
  rows: { site: Site; state: SiteState }[]
  now: number
  reduce: boolean
}) {
  const id = 'ov-sites-title'
  return (
    <Cell cls="ov-cell--sites" reduce={reduce}>
      <section className="ov-box" aria-labelledby={id}>
        <Head id={id} icon={<Plug {...ICON} />} title="Connected sites" meta={rows.length > 0 ? `${nf.format(rows.length)} total` : undefined} />
        {rows.length === 0 ? (
          <p className="ov-empty">
            No sites connected yet. Open the Sites section to add a website and install its key.
          </p>
        ) : (
          <motion.ul className="ov-sites" {...variantsFor(reduce, LIST)}>
            {rows.map(({ site, state }) => (
              <motion.li key={site.id} className="ov-site" {...variantsFor(reduce, ITEM)}>
                <span className={`ov-status ov-status--${state}`} aria-hidden="true" />
                <div className="ov-site-body">
                  <div className="ov-site-name">{site.name}</div>
                  <div className="ov-site-meta">
                    {site.last_seen_at ? `Last seen ${relativeTime(site.last_seen_at, now)}` : 'Never seen'}
                  </div>
                </div>
                <span className={`ax-badge ${state === 'live' ? 'ax-badge--accent' : state === 'stale' ? 'ax-badge--warn' : ''}`}>
                  {STATE_LABEL[state]}
                </span>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </section>
    </Cell>
  )
}

/* ---------- box 5: event types donut ---------- */

const R_DONUT = 38
const C_DONUT = 2 * Math.PI * R_DONUT
const GAP_DONUT = 1.5

function TypesBox({
  rows,
  total,
  reduce,
}: {
  rows: { type: EventType; label: string; count: number }[]
  total: number
  reduce: boolean
}) {
  const id = 'ov-types-title'
  let acc = 0
  const segments = rows.map((r, i) => {
    const frac = total > 0 ? r.count / total : 0
    const len = Math.max(0, frac * C_DONUT - GAP_DONUT)
    const start = acc * C_DONUT
    acc += frac
    return { ...r, len, offset: -start, tint: SEG_TINTS[i % SEG_TINTS.length], pct: Math.round(frac * 100), i }
  })
  const summary =
    total === 0
      ? 'Donut chart of event types. No events yet.'
      : `Donut chart of event types across ${nf.format(total)} events. ${rows.map((r) => `${r.label} ${nf.format(r.count)}`).join(', ')}.`

  return (
    <Cell cls="ov-cell--types" reduce={reduce}>
      <section className="ov-box ov-box--types" aria-labelledby={id}>
        <Head id={id} icon={<ChartPie {...ICON} />} title="Event types" />
        <div className="ov-donut">
          <div className="ov-ring-wrap">
            <svg viewBox="0 0 100 100" role="img" aria-label={summary} className="ov-ring-svg">
              <circle cx="50" cy="50" r={R_DONUT} className="ov-ring-track" />
              <g transform="rotate(-90 50 50)">
                {segments.map((s) => (
                  <motion.circle
                    key={s.type}
                    cx="50"
                    cy="50"
                    r={R_DONUT}
                    className="ov-seg"
                    style={{ strokeOpacity: s.tint }}
                    strokeDasharray={`${s.len} ${C_DONUT}`}
                    strokeDashoffset={s.offset}
                    {...(reduce
                      ? {}
                      : {
                          variants: {
                            hidden: { opacity: 0, rotate: -70 },
                            show: {
                              opacity: 1,
                              rotate: 0,
                              transition: { duration: 1, ease: EASE, delay: 0.15 + s.i * 0.12 },
                            },
                          } as Variants,
                        })}
                  />
                ))}
              </g>
            </svg>
            <div className="ov-ring-center">
              <CountUp value={total} reduce={reduce} />
              <span>{total === 1 ? 'event, all time' : 'events, all time'}</span>
            </div>
          </div>
          {rows.length === 0 ? (
            <p className="ov-empty">No events yet. The breakdown by type appears once messages arrive.</p>
          ) : (
            <motion.ul className="ov-legend" {...variantsFor(reduce, LIST)}>
              {segments.map((s) => (
                <motion.li key={s.type} {...variantsFor(reduce, ITEM)}>
                  <span className="ov-swatch" style={{ opacity: s.tint }} aria-hidden="true" />
                  <span className="ov-legend-label">{s.label}</span>
                  <span className="ax-num ov-legend-count">
                    {nf.format(s.count)} <span className="ov-faint">({s.pct}%)</span>
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </div>
      </section>
    </Cell>
  )
}

/* ---------- box 6: recent activity feed (clickable) ---------- */

function ActivityBox({
  events,
  siteName,
  now,
  onOpenInbox,
  reduce,
}: {
  events: SiteEvent[]
  siteName: Map<string, string>
  now: number
  onOpenInbox: () => void
  reduce: boolean
}) {
  const id = 'ov-activity-title'
  return (
    <Cell cls="ov-cell--activity" reduce={reduce}>
      <section className="ov-box ov-box--activity" aria-labelledby={id}>
        <Head id={id} icon={<Inbox {...ICON} />} title="Recent activity" meta="Latest 6" />
        {events.length === 0 ? (
          <p className="ov-empty">No activity yet. Messages from your connected sites appear here.</p>
        ) : (
          <motion.ul className="ov-feed" {...variantsFor(reduce, LIST)}>
            {events.map((e) => (
              <motion.li key={e.id} {...variantsFor(reduce, ROW)}>
                <button type="button" className="ov-row" onClick={onOpenInbox}>
                  <span className={`ov-row-dot ${e.status === 'new' ? 'ov-row-dot--new' : ''}`} aria-hidden="true" />
                  <span className="ov-row-body">
                    <span className="ov-row-title">{e.title || TYPE_LABEL[e.type]}</span>
                    <span className="ov-row-meta">
                      {TYPE_LABEL[e.type]} from {e.from_name ?? e.from_email ?? 'unknown sender'}
                      {siteName.get(e.site_id) ? ` on ${siteName.get(e.site_id)}` : ''} · {STATUS_LABEL[e.status]}
                    </span>
                  </span>
                  <span className="ov-row-time">{relativeTime(e.created_at, now)}</span>
                </button>
              </motion.li>
            ))}
          </motion.ul>
        )}
        <button type="button" className="ov-link" onClick={onOpenInbox}>
          Open inbox
        </button>
      </section>
    </Cell>
  )
}

/* ---------- box 7: response rate ring ---------- */

const R_RING = 44
const C_RING = 2 * Math.PI * R_RING

function ResponseBox({
  done,
  total,
  reduce,
}: {
  done: number
  total: number
  reduce: boolean
}) {
  const id = 'ov-response-title'
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  const targetOffset = C_RING * (1 - pct / 100)
  const ringVariants: Variants = {
    hidden: { strokeDashoffset: C_RING },
    show: { strokeDashoffset: targetOffset, transition: { duration: 1.4, ease: EASE, delay: 0.2 } },
  }
  return (
    <Cell cls="ov-cell--response" reduce={reduce}>
      <section className="ov-box ov-box--response" aria-labelledby={id}>
        <Head id={id} icon={<CircleCheck {...ICON} />} title="Response rate" />
        <div className="ov-ring-wrap ov-ring-wrap--lg">
          <svg
            viewBox="0 0 120 120"
            role="img"
            className="ov-ring-svg"
            aria-label={
              total === 0
                ? 'Response rate ring. No events yet.'
                : `Response rate ring. ${pct} percent of events are marked done, ${nf.format(done)} of ${nf.format(total)}.`
            }
          >
            <circle cx="60" cy="60" r={R_RING} className="ov-ring-track" strokeWidth={9} />
            <motion.circle
              cx="60"
              cy="60"
              r={R_RING}
              className="ov-ring-value"
              transform="rotate(-90 60 60)"
              strokeWidth={9}
              strokeLinecap="round"
              strokeDasharray={C_RING}
              strokeDashoffset={reduce ? targetOffset : C_RING}
              {...variantsFor(reduce, ringVariants)}
            />
          </svg>
          <div className="ov-ring-center">
            {total > 0 ? (
              <CountUp value={pct} reduce={reduce} format={(n) => `${nf.format(n)}%`} />
            ) : (
              <span className="ov-ring-empty">No events</span>
            )}
          </div>
        </div>
        <p className="ov-sub ov-sub--center">
          {total === 0
            ? 'The ring fills in as events are marked done.'
            : `${nf.format(done)} of ${nf.format(total)} ${total === 1 ? 'event' : 'events'} marked done.`}
        </p>
      </section>
    </Cell>
  )
}

/* ---------- loading skeleton, shaped like the final boxes ---------- */

function OverviewSkeleton({ reduce }: { reduce: boolean }) {
  const cells: { cls: string; shape: string }[] = [
    { cls: 'ov-cell--new', shape: 'ov-skel--new' },
    { cls: 'ov-cell--trend', shape: 'ov-skel--trend' },
    { cls: 'ov-cell--web', shape: 'ov-skel--web' },
    { cls: 'ov-cell--sites', shape: 'ov-skel--sites' },
    { cls: 'ov-cell--types', shape: 'ov-skel--types' },
    { cls: 'ov-cell--activity', shape: 'ov-skel--activity' },
    { cls: 'ov-cell--response', shape: 'ov-skel--response' },
  ]
  return (
    <div className="ov-grid" aria-busy="true" aria-label="Loading overview">
      {cells.map((c) => (
        <Cell key={c.cls} cls={c.cls} reduce={reduce}>
          <div className={`ax-skeleton ov-skel ${c.shape}`} />
        </Cell>
      ))}
    </div>
  )
}

/* ---------- screen ---------- */

export function Overview({ events, sites, loading, onOpenInbox }: OverviewProps): JSX.Element {
  const reduce = Boolean(useReducedMotion())
  const [now] = useState(() => Date.now())

  const siteName = useMemo(() => new Map(sites.map((s) => [s.id, s.name])), [sites])

  const newCount = useMemo(() => events.filter((e) => e.status === 'new').length, [events])
  const doneCount = useMemo(() => events.filter((e) => e.status === 'done').length, [events])
  const series = useMemo(() => buildSeries(events, now), [events, now])

  const siteRows = useMemo(() => {
    const counts = new Map<string, number>()
    for (const e of events) counts.set(e.site_id, (counts.get(e.site_id) ?? 0) + 1)
    return sites
      .map((s) => ({ id: s.id, name: s.name, count: counts.get(s.id) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  }, [events, sites])

  const typeRows = useMemo(() => {
    const counts = new Map<EventType, number>()
    // Unknown types are bucketed as "other" so the segments always add up to the total.
    for (const e of events) {
      const t: EventType = e.type in TYPE_LABEL ? e.type : 'other'
      counts.set(t, (counts.get(t) ?? 0) + 1)
    }
    return TYPE_ORDER.map((t) => ({ type: t, label: TYPE_LABEL[t], count: counts.get(t) ?? 0 }))
      .filter((r) => r.count > 0)
      .sort((a, b) => b.count - a.count)
  }, [events])

  const connected = useMemo(
    () =>
      sites
        .map((site) => ({ site, state: siteState(site, now) }))
        .sort((a, b) => STATE_RANK[a.state] - STATE_RANK[b.state] || a.site.name.localeCompare(b.site.name)),
    [sites, now],
  )

  const recent = useMemo(
    () => [...events].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).slice(0, 6),
    [events],
  )

  if (loading) return <OverviewSkeleton reduce={reduce} />

  return (
    <div className="ov-grid">
      <NewMessagesBox count={newCount} siteCount={sites.length} reduce={reduce} />
      <TrendBox days={series} reduce={reduce} />
      <WebsiteBox rows={siteRows} reduce={reduce} />
      <SitesBox rows={connected} now={now} reduce={reduce} />
      <TypesBox rows={typeRows} total={events.length} reduce={reduce} />
      <ActivityBox events={recent} siteName={siteName} now={now} onOpenInbox={onOpenInbox} reduce={reduce} />
      <ResponseBox done={doneCount} total={events.length} reduce={reduce} />
    </div>
  )
}
