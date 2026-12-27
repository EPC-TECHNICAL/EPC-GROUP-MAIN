import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { Check, Copy, Globe, LoaderCircle, Plus, RotateCw, Trash2, TriangleAlert } from 'lucide-react'
import { WEBSITE_SITE_ID } from '../../lib/useAdminData'
import { api } from '../../lib/api'
import type { Site } from '../../lib/types'
import '../../styles/admin/panels.css'

const ICON = { strokeWidth: 1.75 } as const
const EASE = [0.16, 1, 0.3, 1] as const
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DOMAIN_RE = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/

type Reveal = { siteName: string; apiKey: string; kind: 'created' | 'rotated' }
type CreateField = 'name' | 'slug' | 'domain'

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}

const PRODUCTS_MODULE = 'products'
const MODULE_LABELS: Record<string, string> = { [PRODUCTS_MODULE]: 'Products' }

function itemVariants(reduce: boolean): Variants {
  return {
    hidden: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 10 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: EASE } },
  }
}

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.'
}

/** Lowercase, hyphen-separated slug derived from a name. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

/** Accepts "https://www.example.com/" and returns "www.example.com". */
function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
}

function relativeTime(iso: string | null): string {
  if (!iso) return 'Never seen'
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return 'Unknown'
  const min = Math.round((Date.now() - then) / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min ago`
  const hr = Math.round(min / 60)
  if (hr < 24) return `${hr} hr ago`
  const day = Math.round(hr / 24)
  if (day < 30) return `${day} day${day === 1 ? '' : 's'} ago`
  return new Date(then).toLocaleDateString()
}

function snippetFor(apiKey: string): string {
  const endpoint = `${window.location.origin}/api/ingest`
  return [
    `fetch('${endpoint}', {`,
    `  method: 'POST',`,
    `  headers: {`,
    `    'Content-Type': 'application/json',`,
    `    'x-api-key': '${apiKey}'`,
    `  },`,
    `  body: JSON.stringify({`,
    `    type: 'query',`,
    `    title: 'New question from the website',`,
    `    body: 'Message text goes here',`,
    `    from_name: 'Visitor name',`,
    `    from_email: 'visitor@example.com'`,
    `  })`,
    `})`,
  ].join('\n')
}

export function SitesPanel(props: { sites: Site[]; onChanged: () => void }) {
  const { sites, onChanged } = props
  const reduce = useReducedMotion() === true
  const uid = useId()
  const item = itemVariants(reduce)

  const [reveal, setReveal] = useState<Reveal | null>(null)
  const revealRef = useRef<HTMLElement>(null)
  const [busy, setBusy] = useState<string | null>(null) // `${action}:${siteId}`
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({})
  const [confirmId, setConfirmId] = useState<string | null>(null)

  // Connect form state
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [domain, setDomain] = useState('')
  const [touched, setTouched] = useState<Partial<Record<CreateField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  const [copied, setCopied] = useState<string | null>(null)
  const [copyError, setCopyError] = useState<string | null>(null)

  useEffect(() => {
    if (reveal) revealRef.current?.focus()
  }, [reveal])

  const setRowError = (id: string, message: string | null) =>
    setRowErrors(prev => {
      const next = { ...prev }
      if (message) next[id] = message
      else delete next[id]
      return next
    })

  const copy = async (key: string, text: string) => {
    setCopyError(null)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied(c => (c === key ? null : c)), 2000)
    } catch {
      setCopyError('Copy failed. Select the text and copy it manually.')
    }
  }

  const runRowAction = async (
    action: 'toggle' | 'rotate' | 'delete' | 'modules',
    site: Site,
    task: () => Promise<void>,
  ) => {
    setBusy(`${action}:${site.id}`)
    setRowError(site.id, null)
    try {
      await task()
      onChanged()
    } catch (err) {
      setRowError(site.id, messageOf(err))
    } finally {
      setBusy(null)
    }
  }

  const toggleActive = (site: Site) =>
    runRowAction('toggle', site, () => api.setSiteActive(site.id, !site.active).then(() => undefined))

  const rotateKey = (site: Site) =>
    runRowAction('rotate', site, async () => {
      const res = await api.rotateSiteKey(site.id)
      setCopied(null)
      setReveal({ siteName: site.name, apiKey: res.apiKey, kind: 'rotated' })
    })

  const toggleModule = (site: Site, mod: string) => {
    const current = site.modules ?? []
    const next = current.includes(mod) ? current.filter(m => m !== mod) : [...current, mod]
    return runRowAction('modules', site, () => api.setSiteModules(site.id, next).then(() => undefined))
  }

  const deleteSite = (site: Site) =>
    runRowAction('delete', site, async () => {
      await api.deleteSite(site.id)
      setConfirmId(null)
      setReveal(r => (r && r.siteName === site.name ? null : r))
    })

  // Connect form
  const nameError = !name.trim()
    ? 'Enter the website name.'
    : name.trim().length > 80
      ? 'Keep the name under 80 characters.'
      : undefined
  const slugError = !SLUG_RE.test(slug) || slug.length < 2 || slug.length > 60
    ? 'Use 2 to 60 lowercase letters, digits and hyphens.'
    : undefined
  const normalizedDomain = normalizeDomain(domain)
  const domainError = normalizedDomain && !DOMAIN_RE.test(normalizedDomain)
    ? 'Enter a domain such as example.com.'
    : undefined
  const formValid = !nameError && !slugError && !domainError

  const shownErr = (field: CreateField, error?: string) =>
    submitted || touched[field] ? error : undefined

  const onNameChange = (value: string) => {
    setName(value)
    if (!slugEdited) setSlug(slugify(value))
  }

  const onSlugChange = (value: string) => {
    setSlugEdited(true)
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
  }

  const onConnect = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    setCreateError(null)
    if (!formValid || creating) {
      document
        .getElementById(nameError ? `${uid}-name` : slugError ? `${uid}-slug` : `${uid}-domain`)
        ?.focus()
      return
    }
    setCreating(true)
    try {
      const res = await api.createSite({
        name: name.trim(),
        slug,
        domain: normalizedDomain || undefined,
      })
      setCopied(null)
      setReveal({ siteName: res.site.name, apiKey: res.apiKey, kind: 'created' })
      setName('')
      setSlug('')
      setSlugEdited(false)
      setDomain('')
      setTouched({})
      setSubmitted(false)
      onChanged()
    } catch (err) {
      setCreateError(messageOf(err))
    } finally {
      setCreating(false)
    }
  }

  const sortedSites = sites
  const nameId = `${uid}-name`
  const slugId = `${uid}-slug`
  const domainId = `${uid}-domain`

  return (
    <section aria-labelledby={`${uid}-title`}>
      <div className="ax-panel-head">
        <div>
          <h2 id={`${uid}-title`} className="ax-panel-title">Connected websites</h2>
          <p className="ax-sub">
            Each website posts events to your admin with its own key. Keys are never stored in plain text, so a lost key has to be rotated.
          </p>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {reveal && (
          <motion.section
            key={reveal.apiKey}
            ref={revealRef}
            tabIndex={-1}
            className="ax-site-reveal"
            aria-labelledby={`${uid}-reveal-title`}
            initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: reduce ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.35, ease: EASE }}
          >
            <h3 id={`${uid}-reveal-title`}>
              {reveal.kind === 'created' ? `Website connected: ${reveal.siteName}` : `New key for ${reveal.siteName}`}
            </h3>
            <p className="ax-site-warn">
              <TriangleAlert size={16} {...ICON} aria-hidden="true" />
              This key is shown only once. Copy it now and store it with the website. It will not be shown again.
            </p>

            <div className="ax-site-keyrow">
              <code aria-label="API key">{reveal.apiKey}</code>
              <button
                type="button"
                className="ax-btn ax-btn--primary"
                onClick={() => void copy('key', reveal.apiKey)}
              >
                {copied === 'key' ? <Check size={15} {...ICON} aria-hidden="true" /> : <Copy size={15} {...ICON} aria-hidden="true" />}
                {copied === 'key' ? 'Copied' : 'Copy key'}
              </button>
            </div>

            <div className="ax-site-snippet">
              <div className="ax-site-snippet-head">
                <span>Send events from the website</span>
                <button type="button" className="ax-btn" onClick={() => void copy('snippet', snippetFor(reveal.apiKey))}>
                  {copied === 'snippet' ? <Check size={14} {...ICON} aria-hidden="true" /> : <Copy size={14} {...ICON} aria-hidden="true" />}
                  {copied === 'snippet' ? 'Copied' : 'Copy snippet'}
                </button>
              </div>
              <pre className="ax-site-pre">
                <code>{snippetFor(reveal.apiKey)}</code>
              </pre>
            </div>

            {copyError && <div className="ax-error ax-panel-err" role="alert">{copyError}</div>}

            <div className="ax-site-reveal-foot">
              <button type="button" className="ax-btn" onClick={() => setReveal(null)}>
                I have copied the key
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <div className="ax-site-layout">
        <div>
          {sortedSites.length === 0 ? (
            <div className="ax-card ax-site-empty">
              <Globe size={28} {...ICON} aria-hidden="true" />
              <p>No websites connected yet. Connect one to start receiving events here.</p>
            </div>
          ) : (
            <motion.ul
              className="ax-site-list"
              variants={listVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              aria-label="Connected websites"
            >
              {sortedSites.map(site => {
                const rowBusy = (action: string) => busy === `${action}:${site.id}`
                const anyBusy = busy !== null && busy.endsWith(`:${site.id}`)
                const toggleLabel = `toggle-${site.id}`
                const modules = site.modules ?? []
                const hasProducts = modules.includes(PRODUCTS_MODULE)
                const moduleBusy = rowBusy('modules')
                return (
                  <motion.li key={site.id} variants={item} className="ax-card ax-site-item">
                    <div className="ax-site-row">
                      <div className="ax-site-id">
                        <p className="ax-site-name">{site.name}</p>
                        <p className="ax-site-domain">{site.domain || 'No domain set'}</p>
                      </div>
                      <span className={site.active ? 'ax-badge ax-badge--accent' : 'ax-badge'}>
                        {site.active ? 'Active' : 'Paused'}
                      </span>
                    </div>

                    <code className="ax-site-key">{site.key_prefix}...</code>

                    <div className="ax-site-meta">
                      <span>Last seen: {relativeTime(site.last_seen_at)}</span>
                      <span>Slug: {site.slug}</span>
                    </div>

                    <div className="ax-site-modules" role="group" aria-label={`Modules for ${site.name}`}>
                      <span className="ax-site-modules-label">Modules</span>
                      {modules.length === 0 ? (
                        <span className="ax-badge">None enabled</span>
                      ) : (
                        modules.map(m => (
                          <span key={m} className="ax-badge ax-badge--accent">{MODULE_LABELS[m] ?? m}</span>
                        ))
                      )}
                      {site.id !== WEBSITE_SITE_ID && (
                        <button
                          type="button"
                          className="ax-btn"
                          onClick={() => void toggleModule(site, PRODUCTS_MODULE)}
                          disabled={anyBusy}
                          aria-busy={moduleBusy}
                        >
                          {moduleBusy ? 'Saving' : hasProducts ? 'Disable products' : 'Enable products'}
                        </button>
                      )}
                    </div>

                    {rowErrors[site.id] && (
                      <div className="ax-error ax-site-err" role="alert">{rowErrors[site.id]}</div>
                    )}

                    <div className="ax-site-actions">
                      <div className="ax-site-toggle">
                        <button
                          type="button"
                          role="switch"
                          className="ax-site-switch"
                          aria-checked={site.active}
                          aria-labelledby={toggleLabel}
                          aria-busy={rowBusy('toggle')}
                          disabled={anyBusy}
                          onClick={() => void toggleActive(site)}
                        />
                        <span id={toggleLabel}>{rowBusy('toggle') ? 'Saving' : site.active ? 'Active' : 'Paused'}</span>
                      </div>

                      <span className="ax-site-spacer" />

                      {confirmId === site.id ? (
                        <div className="ax-site-confirm" role="group" aria-label={`Confirm delete ${site.name}`}>
                          <span>Delete {site.name}? This cannot be undone.</span>
                          <button type="button" className="ax-btn" onClick={() => setConfirmId(null)} disabled={anyBusy}>
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="ax-btn ax-btn--danger"
                            onClick={() => void deleteSite(site)}
                            disabled={anyBusy}
                            aria-busy={rowBusy('delete')}
                          >
                            {rowBusy('delete') ? (
                              <>
                                <LoaderCircle size={14} {...ICON} className="ax-panel-spin" aria-hidden="true" />
                                Deleting
                              </>
                            ) : (
                              'Delete'
                            )}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="ax-btn"
                            onClick={() => void rotateKey(site)}
                            disabled={anyBusy}
                            aria-busy={rowBusy('rotate')}
                          >
                            {rowBusy('rotate') ? (
                              <LoaderCircle size={14} {...ICON} className="ax-panel-spin" aria-hidden="true" />
                            ) : (
                              <RotateCw size={14} {...ICON} aria-hidden="true" />
                            )}
                            {rowBusy('rotate') ? 'Rotating' : 'Rotate key'}
                          </button>
                          <button
                            type="button"
                            className="ax-btn ax-btn--danger"
                            onClick={() => {
                              setRowError(site.id, null)
                              setConfirmId(site.id)
                            }}
                            disabled={anyBusy}
                            aria-label={`Delete ${site.name}`}
                          >
                            <Trash2 size={14} {...ICON} aria-hidden="true" />
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </motion.li>
                )
              })}
            </motion.ul>
          )}
        </div>

        <form className="ax-card ax-site-form-card" onSubmit={onConnect} noValidate aria-busy={creating}>
          <h3>Connect a website</h3>
          <p className="ax-sub">Give the site a name and a slug. You get one API key to paste into the site.</p>

          <div className="ax-field">
            <label className="ax-label" htmlFor={nameId}>Website name (required)</label>
            <input
              id={nameId}
              className="ax-input"
              type="text"
              value={name}
              onChange={e => onNameChange(e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, name: true }))}
              aria-required="true"
              aria-invalid={shownErr('name', nameError) ? true : undefined}
              aria-describedby={shownErr('name', nameError) ? `${nameId}-err` : undefined}
            />
            {shownErr('name', nameError) && (
              <span className="ax-site-invalid" id={`${nameId}-err`}>{nameError}</span>
            )}
          </div>

          <div className="ax-field">
            <label className="ax-label" htmlFor={slugId}>Slug (required)</label>
            <input
              id={slugId}
              className="ax-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={slug}
              onChange={e => onSlugChange(e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, slug: true }))}
              aria-required="true"
              aria-invalid={shownErr('slug', slugError) ? true : undefined}
              aria-describedby={shownErr('slug', slugError) ? `${slugId}-err` : `${slugId}-help`}
            />
            {shownErr('slug', slugError) ? (
              <span className="ax-site-invalid" id={`${slugId}-err`}>{slugError}</span>
            ) : (
              <span className="ax-site-help" id={`${slugId}-help`}>
                Filled from the name. Lowercase letters, digits and hyphens only.
              </span>
            )}
          </div>

          <div className="ax-field">
            <label className="ax-label" htmlFor={domainId}>Domain (optional)</label>
            <input
              id={domainId}
              className="ax-input"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="example.com"
              value={domain}
              onChange={e => setDomain(e.target.value)}
              onBlur={() => setTouched(t => ({ ...t, domain: true }))}
              aria-invalid={shownErr('domain', domainError) ? true : undefined}
              aria-describedby={shownErr('domain', domainError) ? `${domainId}-err` : `${domainId}-help`}
            />
            {shownErr('domain', domainError) ? (
              <span className="ax-site-invalid" id={`${domainId}-err`}>{domainError}</span>
            ) : (
              <span className="ax-site-help" id={`${domainId}-help`}>Where the site is hosted. Used as a label only.</span>
            )}
          </div>

          {createError && <div className="ax-error" role="alert" style={{ marginBottom: 16 }}>{createError}</div>}

          <button
            type="submit"
            className="ax-btn ax-btn--primary"
            disabled={creating || !formValid}
            aria-busy={creating}
          >
            {creating ? (
              <>
                <LoaderCircle size={15} {...ICON} className="ax-panel-spin" aria-hidden="true" />
                Connecting
              </>
            ) : (
              <>
                <Plus size={15} {...ICON} aria-hidden="true" />
                Connect website
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  )
}
