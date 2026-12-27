import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { Check, Copy, Globe, ImageOff, LoaderCircle, Minus, Package, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react'
import { api } from '../../lib/api'
import { WEBSITE_SITE_ID } from '../../lib/useAdminData'
import type { Product, ProductInput, ProductStatus, Site } from '../../lib/types'
import '../../styles/admin/products.css'

const ICON = { strokeWidth: 1.75 } as const
const EASE = [0.16, 1, 0.3, 1] as const
const PRODUCTS_MODULE = 'products'
const MAX_IMAGES = 6
const MAX_ATTRIBUTES = 12
const SUMMARY_MAX = 200
const UNITS = ['kg', 'quintal', 'tonne', 'dozen', 'piece', 'box', 'pack', 'litre', 'acre'] as const
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const IMAGE_RE = /^(https?:\/\/\S+|data:image\/[a-z0-9.+-]+;base64,\S+)$/i
/** Local file uploads only exist in demo builds. Otherwise admins paste image URLs. */
const UPLOAD_ENABLED = import.meta.env.VITE_DEMO_MODE === 'true'
const NUMBER_FMT = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

const STATUS_LABEL: Record<ProductStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  archived: 'Archived',
}

const STATUS_BADGE: Record<ProductStatus, string> = {
  published: 'ax-badge ax-badge--accent',
  draft: 'ax-badge ax-badge--warn',
  archived: 'ax-badge',
}

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
}

function itemVariants(reduce: boolean): Variants {
  return {
    hidden: { opacity: reduce ? 1 : 0, y: reduce ? 0 : 10 },
    show: { opacity: 1, y: 0, transition: { duration: reduce ? 0 : 0.45, ease: EASE } },
  }
}

let rowSeq = 0
const newId = () => ++rowSeq

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.'
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

function numberText(n: number | null | undefined): string {
  return n === null || n === undefined ? '' : String(n)
}

export function formatPrice(p: Product): string {
  if (p.price === null || p.price === undefined) return 'Price on request'
  const base = `Rs ${NUMBER_FMT.format(p.price)}`
  return p.unit ? `${base} / ${p.unit}` : base
}

export function stockLabel(stock: number | null): string {
  if (stock === null || stock === undefined) return 'Not tracked'
  if (stock === 0) return 'Out of stock'
  return `${NUMBER_FMT.format(stock)} in stock`
}

function describedBy(id: string, help?: string, error?: string): string | undefined {
  const ids = [help ? `${id}-help` : '', error ? `${id}-err` : ''].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

type ImageRow = { id: number; url: string }
type AttrRow = { id: number; key: string; value: string }

type FormState = {
  name: string
  slug: string
  /** Once the admin edits the slug by hand, the name no longer overwrites it. */
  slugEdited: boolean
  category: string
  price: string
  unit: string
  stock: string
  status: ProductStatus
  summary: string
  description: string
  images: ImageRow[]
  attributes: AttrRow[]
}

type FormField = 'name' | 'slug' | 'category' | 'price' | 'stock' | 'summary' | 'description' | 'images' | 'attributes'
type FormErrors = Partial<Record<FormField, string>>

function toForm(p: Product | null): FormState {
  return {
    name: p?.name ?? '',
    slug: p?.slug ?? '',
    slugEdited: p !== null,
    category: p?.category ?? '',
    price: numberText(p?.price),
    unit: p?.unit ?? '',
    stock: numberText(p?.stock),
    status: p?.status ?? 'draft',
    summary: p?.summary ?? '',
    description: p?.description ?? '',
    images: (p?.images ?? []).map(url => ({ id: newId(), url })),
    attributes: Object.entries(p?.attributes ?? {}).map(([key, value]) => ({ id: newId(), key, value })),
  }
}

function imageRowError(url: string): string | undefined {
  const v = url.trim()
  if (!v) return undefined
  return IMAGE_RE.test(v) ? undefined : 'Use a full address that starts with https://'
}

function validate(f: FormState): FormErrors {
  const errs: FormErrors = {}
  const name = f.name.trim()
  if (!name) errs.name = 'Enter a product name.'
  else if (name.length > 120) errs.name = 'Keep the name under 120 characters.'

  const slug = f.slug.trim()
  if (!slug) errs.slug = 'Enter a slug, or type a name to create one.'
  else if (slug.length > 80) errs.slug = 'Keep the slug under 80 characters.'
  else if (!SLUG_RE.test(slug)) errs.slug = 'Use lowercase letters, numbers and single hyphens.'

  if (f.category.trim().length > 60) errs.category = 'Keep the category under 60 characters.'

  if (f.price.trim()) {
    const price = Number(f.price)
    if (!Number.isFinite(price) || price < 0) errs.price = 'Enter a price of 0 or more, or leave blank for price on request.'
  }

  if (f.stock.trim()) {
    const stock = Number(f.stock)
    if (!Number.isInteger(stock) || stock < 0) errs.stock = 'Enter a whole number of 0 or more, or leave blank to skip stock tracking.'
  }

  if (f.summary.trim().length > SUMMARY_MAX) errs.summary = `Keep the summary to ${SUMMARY_MAX} characters.`
  if (f.description.length > 5000) errs.description = 'Keep the description under 5,000 characters.'

  if (f.images.length > MAX_IMAGES) errs.images = `Use up to ${MAX_IMAGES} images.`
  else if (f.images.some(r => imageRowError(r.url))) errs.images = 'Fix the image addresses below.'

  const filled = f.attributes.filter(r => r.key.trim() || r.value.trim())
  if (f.attributes.length > MAX_ATTRIBUTES) {
    errs.attributes = `Use up to ${MAX_ATTRIBUTES} attributes.`
  } else if (f.attributes.some(r => !r.key.trim() && r.value.trim())) {
    errs.attributes = 'Each attribute needs a name.'
  } else {
    const keys = filled.map(r => r.key.trim().toLowerCase())
    if (new Set(keys).size !== keys.length) errs.attributes = 'Attribute names must be unique.'
    else if (filled.some(r => r.key.trim().length > 40)) errs.attributes = 'Keep attribute names under 40 characters.'
  }
  return errs
}

function toInput(f: FormState): Omit<ProductInput, 'site_id'> {
  const attributes: Record<string, string> = {}
  for (const row of f.attributes) {
    const key = row.key.trim()
    if (key) attributes[key] = row.value.trim()
  }
  return {
    name: f.name.trim(),
    slug: f.slug.trim(),
    category: f.category.trim(),
    price: f.price.trim() === '' ? null : Number(f.price),
    unit: f.unit,
    stock: f.stock.trim() === '' ? null : Number(f.stock),
    status: f.status,
    summary: f.summary.trim(),
    description: f.description.trim(),
    images: f.images.map(r => r.url.trim()).filter(Boolean),
    attributes,
  }
}

function Field(props: { id: string; label: string; help?: string; error?: string; children: ReactNode }) {
  const { id, label, help, error, children } = props
  return (
    <div className="ax-field">
      <label className="ax-label" htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span className="ax-prod-msg ax-prod-msg--err" id={`${id}-err`}>{error}</span>
      ) : help ? (
        <span className="ax-prod-msg" id={`${id}-help`}>{help}</span>
      ) : null}
    </div>
  )
}

/** Cover image in grayscale. Colour fades in on hover or focus. Falls back to the placeholder if the image fails. */
function Cover(props: { src: string | null; name: string }) {
  const { src, name } = props
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (!src || failed) {
    return (
      <div className="ax-prod-placeholder" aria-hidden="true">
        <ImageOff size={24} {...ICON} />
      </div>
    )
  }
  return (
    <>
      <img className="ax-prod-img ax-prod-img--gray" src={src} alt="" aria-hidden="true" loading="lazy" />
      <img
        className="ax-prod-img ax-prod-img--colour"
        src={src}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </>
  )
}

/** Small preview in the drawer's image list. */
function Thumb(props: { url: string }) {
  const { url } = props
  const valid = IMAGE_RE.test(url.trim())
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [url])
  if (!valid || failed) {
    return (
      <div className="ax-prod-thumb ax-prod-thumb--empty" aria-hidden="true">
        <ImageOff size={18} {...ICON} />
      </div>
    )
  }
  return (
    <div className="ax-prod-thumb">
      <img src={url.trim()} alt="" onError={() => setFailed(true)} />
    </div>
  )
}

type DrawerState = { product: Product | null }

export function ProductsPanel(props: { sites: Site[]; onSitesChanged: () => void }) {
  const { sites, onSitesChanged } = props
  const reduce = useReducedMotion() === true
  const uid = useId()
  const titleId = `${uid}-title`
  const searchId = `${uid}-search`

  const productSites = useMemo(
    () => sites.filter(s => (s.modules || []).includes(PRODUCTS_MODULE)),
    [sites],
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const activeSite = productSites.find(s => s.id === selectedId) ?? productSites[0] ?? null
  const siteId = activeSite?.id ?? null

  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [drawer, setDrawer] = useState<DrawerState | null>(null)
  const [togglingIds, setTogglingIds] = useState<ReadonlySet<string>>(() => new Set())
  const [actionError, setActionError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [enableBusy, setEnableBusy] = useState<string | null>(null)
  const [enableError, setEnableError] = useState<string | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)
  const requestRef = useRef(0)
  const copyTimer = useRef<number | null>(null)

  useEffect(() => () => {
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
  }, [])

  const load = useCallback(async (id: string) => {
    const req = ++requestRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const list = await api.listProducts(id)
      if (req === requestRef.current) setProducts(list)
    } catch (err) {
      if (req === requestRef.current) setLoadError(messageOf(err))
    } finally {
      if (req === requestRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!siteId) return
    setProducts([])
    setActionError(null)
    void load(siteId)
  }, [siteId, load])

  const categories = useMemo(
    () =>
      Array.from(new Set(products.map(p => p.category?.trim() ?? '').filter(Boolean))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [products],
  )
  const activeCategory = categoryFilter !== 'all' && categories.includes(categoryFilter) ? categoryFilter : 'all'

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false
      if (activeCategory !== 'all' && (p.category ?? '') !== activeCategory) return false
      if (!q) return true
      return [p.name, p.slug, p.category ?? ''].some(v => v.toLowerCase().includes(q))
    })
  }, [products, query, statusFilter, activeCategory])

  const publishedCount = products.filter(p => p.status === 'published').length
  const hasFilters = query.trim() !== '' || statusFilter !== 'all' || activeCategory !== 'all'

  const openDrawer = (product: Product | null, trigger: HTMLElement | null) => {
    triggerRef.current = trigger
    setActionError(null)
    setDrawer({ product })
  }

  const closeDrawer = useCallback(() => {
    setDrawer(null)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  const onSaved = (saved: Product, mode: 'create' | 'edit') => {
    setProducts(prev => (mode === 'create' ? [saved, ...prev] : prev.map(x => (x.id === saved.id ? saved : x))))
    closeDrawer()
  }

  const onDeleted = (id: string) => {
    setProducts(prev => prev.filter(x => x.id !== id))
    closeDrawer()
  }

  const toggleStatus = async (p: Product) => {
    if (togglingIds.has(p.id)) return
    const prev = p.status
    const next: ProductStatus = prev === 'published' ? 'draft' : 'published'
    setActionError(null)
    setTogglingIds(s => new Set(s).add(p.id))
    setProducts(list => list.map(x => (x.id === p.id ? { ...x, status: next } : x)))
    try {
      const saved = await api.updateProduct(p.id, { status: next })
      setProducts(list => list.map(x => (x.id === p.id ? saved : x)))
    } catch (err) {
      // Roll back only this product, so other in-flight toggles are not affected.
      setProducts(list => list.map(x => (x.id === p.id ? { ...x, status: prev } : x)))
      setActionError(`Could not update ${p.name}. ${messageOf(err)}`)
    } finally {
      setTogglingIds(s => {
        const n = new Set(s)
        n.delete(p.id)
        return n
      })
    }
  }

  const copyCatalog = async () => {
    const url = `${window.location.origin}/api/catalog`
    if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    try {
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    copyTimer.current = window.setTimeout(() => {
      setCopyState('idle')
      copyTimer.current = null
    }, 2000)
  }

  const enableProducts = async (site: Site) => {
    if (enableBusy) return
    setEnableBusy(site.id)
    setEnableError(null)
    try {
      await api.setSiteModules(site.id, Array.from(new Set([...(site.modules || []), PRODUCTS_MODULE])))
      onSitesChanged()
    } catch (err) {
      setEnableError(messageOf(err))
    } finally {
      setEnableBusy(null)
    }
  }

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setCategoryFilter('all')
  }

  const item = itemVariants(reduce)

  if (!activeSite) {
    const candidates = sites.filter(s => s.id !== WEBSITE_SITE_ID)
    return (
      <section aria-labelledby={titleId} className="ax-prod">
        <header className="ax-prod-head">
          <div className="ax-prod-head-text">
            <p className="ax-mono">Catalog</p>
            <h2 id={titleId} className="ax-prod-title">Products</h2>
          </div>
        </header>
        <div className="ax-prod-empty">
          <Package size={28} {...ICON} aria-hidden="true" />
          <h3>Products are not enabled on any website</h3>
          <p>
            Enable Products on a website from the Websites page. Websites with Products turned on get a catalog
            manager here.
          </p>
          {candidates.length > 0 ? (
            <>
              <p className="ax-mono">Or turn it on now</p>
              <div className="ax-prod-enable-list">
                {candidates.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    className="ax-btn"
                    onClick={() => void enableProducts(s)}
                    disabled={enableBusy !== null}
                    aria-busy={enableBusy === s.id}
                  >
                    {enableBusy === s.id ? (
                      <>
                        <LoaderCircle size={14} {...ICON} className="ax-prod-spin" aria-hidden="true" />
                        Enabling
                      </>
                    ) : (
                      <>
                        <Globe size={14} {...ICON} aria-hidden="true" />
                        Enable products on {s.name}
                      </>
                    )}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="ax-prod-msg">Create a website on the Websites page first.</p>
          )}
          {enableError && <div className="ax-error" role="alert">{enableError}</div>}
        </div>
      </section>
    )
  }

  const copyLabel = copyState === 'copied' ? 'Copied' : copyState === 'failed' ? 'Copy failed' : 'Copy catalog URL'

  return (
    <section aria-labelledby={titleId} className="ax-prod">
      <div className="ax-prod-seg ax-prod-seg--sites" role="group" aria-label="Choose a website">
        {productSites.map(s => (
          <button
            key={s.id}
            type="button"
            className="ax-prod-seg-btn"
            aria-pressed={s.id === siteId}
            onClick={() => setSelectedId(s.id)}
          >
            <Globe size={14} {...ICON} aria-hidden="true" />
            {s.name}
          </button>
        ))}
      </div>

      <header className="ax-prod-head">
        <div className="ax-prod-head-text">
          <p className="ax-mono">Products</p>
          <h2 id={titleId} className="ax-prod-title">{activeSite.name}</h2>
        </div>
        <div className="ax-prod-stat">
          <p className="ax-dot ax-prod-count" aria-live="polite">{NUMBER_FMT.format(publishedCount)}</p>
          <p className="ax-mono">Published, of {products.length} total</p>
        </div>
        <div className="ax-prod-actions">
          <button
            type="button"
            className="ax-btn ax-btn--primary"
            onClick={e => openDrawer(null, e.currentTarget)}
          >
            <Plus size={16} {...ICON} aria-hidden="true" />
            Add product
          </button>
          <button type="button" className="ax-btn" onClick={() => void copyCatalog()}>
            {copyState === 'copied' ? (
              <Check size={16} {...ICON} aria-hidden="true" />
            ) : (
              <Copy size={16} {...ICON} aria-hidden="true" />
            )}
            {copyLabel}
          </button>
        </div>
      </header>

      <div className="ax-prod-toolbar">
        <div className="ax-prod-search">
          <label className="sr-only" htmlFor={searchId}>Search products</label>
          <Search size={16} {...ICON} aria-hidden="true" />
          <input
            id={searchId}
            className="ax-input"
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by name"
          />
        </div>
        <div>
          <label className="sr-only" htmlFor={`${searchId}-status`}>Filter by status</label>
          <select
            id={`${searchId}-status`}
            className="ax-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | ProductStatus)}
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor={`${searchId}-cat`}>Filter by category</label>
          <select
            id={`${searchId}-cat`}
            className="ax-select"
            value={activeCategory}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {actionError && <div className="ax-error ax-prod-banner" role="alert">{actionError}</div>}

      {loading && (
        <ul className="ax-prod-grid" aria-busy="true" aria-label="Loading products">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <li key={i} className="ax-prod-cell">
              <div className="ax-prod-tile ax-prod-tile--skel">
                <div className="ax-prod-media ax-skeleton" />
                <div className="ax-prod-body">
                  <div className="ax-skeleton ax-prod-skel-line ax-prod-skel-line--short" />
                  <div className="ax-skeleton ax-prod-skel-line" />
                  <div className="ax-skeleton ax-prod-skel-line ax-prod-skel-line--short" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!loading && loadError && (
        <div className="ax-error ax-prod-banner" role="alert">
          <span>Could not load products. {loadError}</span>
          <button type="button" className="ax-btn" onClick={() => void load(activeSite.id)}>Retry</button>
        </div>
      )}

      {!loading && !loadError && products.length === 0 && (
        <div className="ax-prod-empty">
          <Package size={28} {...ICON} aria-hidden="true" />
          <h3>No products yet</h3>
          <p>Add the first product for {activeSite.name}. Drafts stay hidden from the website until you publish them.</p>
          <button type="button" className="ax-btn ax-btn--primary" onClick={e => openDrawer(null, e.currentTarget)}>
            <Plus size={16} {...ICON} aria-hidden="true" />
            Add your first product
          </button>
        </div>
      )}

      {!loading && !loadError && products.length > 0 && filtered.length === 0 && (
        <div className="ax-prod-empty">
          <h3>No products match these filters</h3>
          <p>Try a different search, or clear the filters to see everything.</p>
          <button type="button" className="ax-btn" onClick={clearFilters}>Clear filters</button>
        </div>
      )}

      {!loading && !loadError && filtered.length > 0 && (
        <>
          <p className="ax-prod-count-line" aria-live="polite">
            Showing {filtered.length} of {products.length} {products.length === 1 ? 'product' : 'products'}
            {hasFilters ? ' (filtered)' : ''}
          </p>
          <motion.ul
            className="ax-prod-grid"
            variants={listVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
          >
            {filtered.map(p => {
              const cover = p.images[0] ?? null
              const toggling = togglingIds.has(p.id)
              return (
                <motion.li key={p.id} variants={item} className="ax-prod-cell">
                  <article className="ax-prod-tile">
                    <button
                      type="button"
                      className="ax-prod-open"
                      onClick={e => openDrawer(p, e.currentTarget)}
                      aria-label={`Open ${p.name}`}
                    >
                      <div className="ax-prod-media">
                        <Cover src={cover} name={p.name} />
                      </div>
                      <div className="ax-prod-body">
                        <p className="ax-mono ax-prod-cat">{p.category || 'Uncategorised'}</p>
                        <h3 className="ax-prod-name">{p.name}</h3>
                        <p className="ax-dot ax-prod-price">{formatPrice(p)}</p>
                        <p className="ax-prod-stock">{stockLabel(p.stock)}</p>
                      </div>
                    </button>
                    <div className="ax-prod-tile-foot">
                      <span className={STATUS_BADGE[p.status]}>{STATUS_LABEL[p.status]}</span>
                      <div className="ax-prod-tile-btns">
                        <button
                          type="button"
                          className="ax-btn ax-prod-tiny"
                          onClick={() => void toggleStatus(p)}
                          disabled={toggling}
                          aria-busy={toggling}
                        >
                          {p.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          className="ax-btn ax-prod-tiny"
                          onClick={e => openDrawer(p, e.currentTarget)}
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={13} {...ICON} aria-hidden="true" />
                          Edit
                        </button>
                      </div>
                    </div>
                  </article>
                </motion.li>
              )
            })}
          </motion.ul>
        </>
      )}

      <AnimatePresence>
        {drawer && (
          <ProductDrawer
            key={drawer.product?.id ?? 'new'}
            product={drawer.product}
            siteId={activeSite.id}
            siteName={activeSite.name}
            categories={categories}
            reduce={reduce}
            onClose={closeDrawer}
            onSaved={onSaved}
            onDeleted={onDeleted}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

type DrawerProps = {
  product: Product | null
  siteId: string
  siteName: string
  categories: string[]
  reduce: boolean
  onClose: () => void
  onSaved: (saved: Product, mode: 'create' | 'edit') => void
  onDeleted: (id: string) => void
}

function ProductDrawer({ product, siteId, siteName, categories, reduce, onClose, onSaved, onDeleted }: DrawerProps) {
  const uid = useId()
  const titleId = `${uid}-title`
  const categoryListId = `${uid}-cats`
  const isEdit = product !== null

  const [form, setForm] = useState<FormState>(() => toForm(product))
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const busyRef = useRef(false)
  const panelRef = useRef<HTMLElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    nameRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || busyRef.current) return
      if (confirming) {
        setConfirming(false)
        return
      }
      onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [confirming, onClose])

  const errors = validate(form)
  const shown = (field: FormField) => (submitted || touched[field] ? errors[field] : undefined)
  const touch = (field: FormField) => setTouched(t => ({ ...t, [field]: true }))
  const patch = (p: Partial<FormState>) => setForm(prev => ({ ...prev, ...p }))

  const setName = (value: string) =>
    setForm(prev => ({ ...prev, name: value, slug: prev.slugEdited ? prev.slug : slugify(value) }))
  const setSlug = (value: string) => setForm(prev => ({ ...prev, slug: value, slugEdited: true }))

  const addImage = () =>
    setForm(prev =>
      prev.images.length >= MAX_IMAGES ? prev : { ...prev, images: [...prev.images, { id: newId(), url: '' }] },
    )
  const setImageUrl = (id: number, url: string) =>
    setForm(prev => ({ ...prev, images: prev.images.map(r => (r.id === id ? { ...r, url } : r)) }))
  const removeImage = (id: number) =>
    setForm(prev => ({ ...prev, images: prev.images.filter(r => r.id !== id) }))

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadError(null)
    if (!file.type.startsWith('image/')) {
      setUploadError('Pick an image file, such as JPG, PNG or WebP.')
      return
    }
    if (form.images.length >= MAX_IMAGES) {
      setUploadError(`Up to ${MAX_IMAGES} images per product.`)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') return
      const url = reader.result
      setForm(prev =>
        prev.images.length >= MAX_IMAGES ? prev : { ...prev, images: [...prev.images, { id: newId(), url }] },
      )
    }
    reader.onerror = () => setUploadError('Could not read that file. Try another image.')
    reader.readAsDataURL(file)
  }

  const addAttribute = () =>
    setForm(prev =>
      prev.attributes.length >= MAX_ATTRIBUTES
        ? prev
        : { ...prev, attributes: [...prev.attributes, { id: newId(), key: '', value: '' }] },
    )
  const setAttr = (id: number, part: 'key' | 'value', value: string) =>
    setForm(prev => ({ ...prev, attributes: prev.attributes.map(r => (r.id === id ? { ...r, [part]: value } : r)) }))
  const removeAttr = (id: number) =>
    setForm(prev => ({ ...prev, attributes: prev.attributes.filter(r => r.id !== id) }))

  const onTrapFocus = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const nodes = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href]',
      ),
    )
    if (nodes.length === 0) return
    const first = nodes[0]
    const last = nodes[nodes.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busyRef.current) return
    setSubmitted(true)
    setSaveError(null)
    if (Object.keys(errors).length > 0) {
      panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    busyRef.current = true
    setSaving(true)
    try {
      const input = toInput(form)
      if (product) {
        const saved = await api.updateProduct(product.id, input)
        onSaved(saved, 'edit')
      } else {
        const saved = await api.createProduct({ ...input, site_id: siteId })
        onSaved(saved, 'create')
      }
    } catch (err) {
      setSaveError(messageOf(err))
    } finally {
      busyRef.current = false
      setSaving(false)
    }
  }

  const onDelete = async () => {
    if (!product || busyRef.current) return
    busyRef.current = true
    setDeleting(true)
    setSaveError(null)
    try {
      await api.deleteProduct(product.id)
      onDeleted(product.id)
    } catch (err) {
      setSaveError(messageOf(err))
      setConfirming(false)
    } finally {
      busyRef.current = false
      setDeleting(false)
    }
  }

  const nameId = `${uid}-name`
  const slugId = `${uid}-slug`
  const categoryId = `${uid}-category`
  const priceId = `${uid}-price`
  const unitId = `${uid}-unit`
  const stockId = `${uid}-stock`
  const summaryId = `${uid}-summary`
  const descId = `${uid}-desc`
  const imagesLabelId = `${uid}-imgs`
  const attrsLabelId = `${uid}-attrs`
  const imagesError = shown('images')
  const attrsError = shown('attributes')
  const summaryLength = form.summary.trim().length
  const busy = saving || deleting

  return (
    <>
      <motion.div
        className="ax-prod-scrim"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.2 }}
        onClick={() => {
          if (!busy) onClose()
        }}
      />
      <motion.aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ax-prod-drawer"
        initial={{ x: reduce ? 0 : '100%', opacity: reduce ? 1 : 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: reduce ? 0 : '100%', opacity: reduce ? 1 : 0.6 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
        onKeyDown={onTrapFocus}
      >
        <div className="ax-prod-drawer-head">
          <div>
            <p className="ax-mono">{siteName}</p>
            <h2 id={titleId}>{isEdit ? 'Edit product' : 'Add product'}</h2>
          </div>
          <button
            type="button"
            className="ax-btn ax-prod-icon"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
          >
            <X size={16} {...ICON} aria-hidden="true" />
          </button>
        </div>

        <form className="ax-prod-form" onSubmit={onSubmit} noValidate>
          <div className="ax-prod-drawer-body">
            <Field id={nameId} label="Name (required)" error={shown('name')}>
              <input
                ref={nameRef}
                id={nameId}
                className="ax-input"
                type="text"
                value={form.name}
                onChange={e => setName(e.target.value)}
                onBlur={() => touch('name')}
                aria-required="true"
                aria-invalid={shown('name') ? true : undefined}
                aria-describedby={describedBy(nameId, undefined, shown('name'))}
              />
            </Field>

            <Field
              id={slugId}
              label="Slug"
              help="Used in the product link. Created from the name until you edit it."
              error={shown('slug')}
            >
              <input
                id={slugId}
                className="ax-input"
                type="text"
                value={form.slug}
                onChange={e => setSlug(e.target.value)}
                onBlur={() => touch('slug')}
                aria-invalid={shown('slug') ? true : undefined}
                aria-describedby={describedBy(slugId, 'Used in the product link. Created from the name until you edit it.', shown('slug'))}
              />
            </Field>

            <div className="ax-prod-row2">
              <Field id={categoryId} label="Category" error={shown('category')}>
                <input
                  id={categoryId}
                  className="ax-input"
                  type="text"
                  list={categoryListId}
                  value={form.category}
                  onChange={e => patch({ category: e.target.value })}
                  onBlur={() => touch('category')}
                  aria-invalid={shown('category') ? true : undefined}
                />
                <datalist id={categoryListId}>
                  {categories.map(c => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Field>
              <div className="ax-field">
                <span className="ax-label" id={`${uid}-status-label`}>Status</span>
                <div className="ax-prod-seg" role="group" aria-labelledby={`${uid}-status-label`}>
                  {(['draft', 'published', 'archived'] as ProductStatus[]).map(s => (
                    <button
                      key={s}
                      type="button"
                      className="ax-prod-seg-btn"
                      aria-pressed={form.status === s}
                      onClick={() => patch({ status: s })}
                    >
                      {STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="ax-prod-row2">
              <Field
                id={priceId}
                label="Price (Rs)"
                help="Blank means price on request."
                error={shown('price')}
              >
                <input
                  id={priceId}
                  className="ax-input"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={form.price}
                  onChange={e => patch({ price: e.target.value })}
                  onBlur={() => touch('price')}
                  aria-invalid={shown('price') ? true : undefined}
                  aria-describedby={describedBy(priceId, 'Blank means price on request.', shown('price'))}
                />
              </Field>
              <Field id={unitId} label="Unit">
                <select id={unitId} className="ax-select" value={form.unit} onChange={e => patch({ unit: e.target.value })}>
                  <option value="">No unit</option>
                  {UNITS.map(u => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </Field>
            </div>

            <Field
              id={stockId}
              label="Stock"
              help="Blank means stock is not tracked."
              error={shown('stock')}
            >
              <input
                id={stockId}
                className="ax-input"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={form.stock}
                onChange={e => patch({ stock: e.target.value })}
                onBlur={() => touch('stock')}
                aria-invalid={shown('stock') ? true : undefined}
                aria-describedby={describedBy(stockId, 'Blank means stock is not tracked.', shown('stock'))}
              />
            </Field>

            <Field
              id={summaryId}
              label="Summary"
              help={`${summaryLength} of ${SUMMARY_MAX} characters`}
              error={shown('summary')}
            >
              <textarea
                id={summaryId}
                className="ax-textarea"
                style={{ minHeight: 84 }}
                maxLength={SUMMARY_MAX + 40}
                value={form.summary}
                onChange={e => patch({ summary: e.target.value })}
                onBlur={() => touch('summary')}
                aria-invalid={shown('summary') ? true : undefined}
                aria-describedby={describedBy(summaryId, `${summaryLength} of ${SUMMARY_MAX} characters`, shown('summary'))}
              />
            </Field>

            <Field id={descId} label="Description" error={shown('description')}>
              <textarea
                id={descId}
                className="ax-textarea"
                style={{ minHeight: 130 }}
                value={form.description}
                onChange={e => patch({ description: e.target.value })}
                onBlur={() => touch('description')}
                aria-invalid={shown('description') ? true : undefined}
              />
            </Field>

            <div className="ax-field" role="group" aria-labelledby={imagesLabelId} aria-describedby={imagesError ? `${imagesLabelId}-err` : undefined}>
              <span className="ax-label" id={imagesLabelId}>
                Images ({form.images.length} of {MAX_IMAGES})
              </span>
              <p className="ax-prod-msg">The first image is the cover. Paste a full image address.</p>
              {form.images.map((row, i) => {
                const inputId = `${uid}-img-${row.id}`
                const rowError = touched.images || submitted ? imageRowError(row.url) : undefined
                return (
                  <div className="ax-prod-img-row" key={row.id}>
                    <Thumb url={row.url} />
                    <div className="ax-prod-img-field">
                      <label className="sr-only" htmlFor={inputId}>Image {i + 1} address</label>
                      <input
                        id={inputId}
                        className="ax-input"
                        type="text"
                        inputMode="url"
                        placeholder="https://"
                        value={row.url}
                        onChange={e => setImageUrl(row.id, e.target.value)}
                        onBlur={() => touch('images')}
                        aria-invalid={rowError ? true : undefined}
                        aria-describedby={rowError ? `${inputId}-err` : undefined}
                      />
                      {rowError && <span className="ax-prod-msg ax-prod-msg--err" id={`${inputId}-err`}>{rowError}</span>}
                      {i === 0 && <span className="ax-prod-msg">Cover</span>}
                    </div>
                    <button
                      type="button"
                      className="ax-btn ax-prod-icon"
                      onClick={() => removeImage(row.id)}
                      aria-label={`Remove image ${i + 1}`}
                    >
                      <Minus size={14} {...ICON} aria-hidden="true" />
                    </button>
                  </div>
                )
              })}
              {imagesError && (
                <span className="ax-prod-msg ax-prod-msg--err" id={`${imagesLabelId}-err`}>{imagesError}</span>
              )}
              <div className="ax-prod-btns">
                <button
                  type="button"
                  className="ax-btn"
                  onClick={addImage}
                  disabled={form.images.length >= MAX_IMAGES}
                >
                  <Plus size={14} {...ICON} aria-hidden="true" />
                  Add image URL
                </button>
                {UPLOAD_ENABLED && (
                  <>
                    <button
                      type="button"
                      className="ax-btn"
                      onClick={() => fileRef.current?.click()}
                      disabled={form.images.length >= MAX_IMAGES}
                    >
                      <Upload size={14} {...ICON} aria-hidden="true" />
                      Upload
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={onPickFile}
                      hidden
                      tabIndex={-1}
                      aria-hidden="true"
                    />
                  </>
                )}
              </div>
              {uploadError && <span className="ax-prod-msg ax-prod-msg--err" role="alert">{uploadError}</span>}
            </div>

            <div className="ax-field" role="group" aria-labelledby={attrsLabelId} aria-describedby={attrsError ? `${attrsLabelId}-err` : undefined}>
              <span className="ax-label" id={attrsLabelId}>
                Attributes ({form.attributes.length} of {MAX_ATTRIBUTES})
              </span>
              <p className="ax-prod-msg">Facts shown on the product page, such as Origin or Grade.</p>
              {form.attributes.map((row, i) => (
                <div className="ax-prod-attr-row" key={row.id}>
                  <input
                    className="ax-input"
                    type="text"
                    placeholder="Name"
                    aria-label={`Attribute ${i + 1} name`}
                    value={row.key}
                    onChange={e => setAttr(row.id, 'key', e.target.value)}
                    onBlur={() => touch('attributes')}
                  />
                  <input
                    className="ax-input"
                    type="text"
                    placeholder="Value"
                    aria-label={`Attribute ${i + 1} value`}
                    value={row.value}
                    onChange={e => setAttr(row.id, 'value', e.target.value)}
                    onBlur={() => touch('attributes')}
                  />
                  <button
                    type="button"
                    className="ax-btn ax-prod-icon"
                    onClick={() => removeAttr(row.id)}
                    aria-label={`Remove attribute ${i + 1}`}
                  >
                    <Minus size={14} {...ICON} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {attrsError && (
                <span className="ax-prod-msg ax-prod-msg--err" id={`${attrsLabelId}-err`}>{attrsError}</span>
              )}
              <div className="ax-prod-btns">
                <button
                  type="button"
                  className="ax-btn"
                  onClick={addAttribute}
                  disabled={form.attributes.length >= MAX_ATTRIBUTES}
                >
                  <Plus size={14} {...ICON} aria-hidden="true" />
                  Add attribute
                </button>
              </div>
            </div>
          </div>

          <div className="ax-prod-drawer-foot">
            {saveError && <div className="ax-error" role="alert">{saveError}</div>}
            {confirming && isEdit ? (
              <div className="ax-prod-confirm" role="group" aria-label="Confirm delete">
                <span>Delete this product? This cannot be undone.</span>
                <div className="ax-prod-btns">
                  <button type="button" className="ax-btn" onClick={() => setConfirming(false)} disabled={deleting}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ax-btn ax-btn--danger"
                    onClick={() => void onDelete()}
                    disabled={deleting}
                    aria-busy={deleting}
                  >
                    {deleting ? (
                      <>
                        <LoaderCircle size={14} {...ICON} className="ax-prod-spin" aria-hidden="true" />
                        Deleting
                      </>
                    ) : (
                      'Confirm delete'
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="ax-prod-btns ax-prod-btns--split">
                {isEdit ? (
                  <button type="button" className="ax-btn ax-btn--danger" onClick={() => setConfirming(true)} disabled={busy}>
                    <Trash2 size={14} {...ICON} aria-hidden="true" />
                    Delete
                  </button>
                ) : (
                  <span />
                )}
                <div className="ax-prod-btns">
                  <button type="button" className="ax-btn" onClick={onClose} disabled={busy}>
                    Cancel
                  </button>
                  <button type="submit" className="ax-btn ax-btn--primary" disabled={busy} aria-busy={saving}>
                    {saving ? (
                      <>
                        <LoaderCircle size={14} {...ICON} className="ax-prod-spin" aria-hidden="true" />
                        Saving
                      </>
                    ) : isEdit ? (
                      'Save changes'
                    ) : (
                      'Add product'
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </motion.aside>
    </>
  )
}

export default ProductsPanel
