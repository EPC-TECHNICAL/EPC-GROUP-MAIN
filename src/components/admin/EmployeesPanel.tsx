import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { LoaderCircle, Mail, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { api } from '../../lib/api'
import { WEBSITE_SITE_ID } from '../../lib/useAdminData'
import type { Employee, EmployeeInput, EmployeeStatus, Site } from '../../lib/types'
import '../../styles/admin/panels.css'

const ICON = { strokeWidth: 1.75 } as const
const EASE = [0.16, 1, 0.3, 1] as const
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^\+?[0-9 ()\-.]{7,20}$/
const ENCRYPTED_NOTE = 'Stored encrypted (AES-256-GCM).'

const STATUS_LABEL: Record<EmployeeStatus, string> = {
  active: 'Active',
  on_leave: 'On leave',
  inactive: 'Inactive',
}

const STATUS_BADGE: Record<EmployeeStatus, string> = {
  active: 'ax-badge ax-badge--accent',
  on_leave: 'ax-badge ax-badge--warn',
  inactive: 'ax-badge',
}

type FormState = {
  full_name: string
  email: string
  role_title: string
  department: string
  site_id: string
  status: EmployeeStatus
  hired_on: string
  phone: string
  notes: string
}
type FormField = keyof FormState
type FormErrors = Partial<Record<FormField, string>>
type DrawerState = { mode: 'create' } | { mode: 'edit'; employee: Employee }

const EMPTY_FORM: FormState = {
  full_name: '',
  email: '',
  role_title: '',
  department: '',
  site_id: '',
  status: 'active',
  hired_on: '',
  phone: '',
  notes: '',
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

/** Two-letter initials from a name, e.g. "Priya Nair" -> "PN". */
export function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0].charAt(0)
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : ''
  return (first + last).toUpperCase() || '?'
}

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'Something went wrong. Please try again.'
}

function toForm(e?: Employee): FormState {
  if (!e) return EMPTY_FORM
  return {
    full_name: e.full_name,
    email: e.email,
    role_title: e.role_title ?? '',
    department: e.department ?? '',
    site_id: e.site_id ?? '',
    status: e.status,
    hired_on: e.hired_on ?? '',
    phone: e.phone ?? '',
    notes: e.notes ?? '',
  }
}

function validate(f: FormState): FormErrors {
  const errs: FormErrors = {}
  const name = f.full_name.trim()
  const email = f.email.trim()
  if (!name) errs.full_name = 'Enter the full name.'
  else if (name.length > 120) errs.full_name = 'Keep the name under 120 characters.'
  if (!email) errs.email = 'Enter an email address.'
  else if (!EMAIL_RE.test(email)) errs.email = 'Enter a valid email, such as name@company.com.'
  if (f.phone.trim() && !PHONE_RE.test(f.phone.trim())) {
    errs.phone = 'Use digits, with an optional leading +, spaces, dashes or brackets.'
  }
  if (f.notes.length > 2000) errs.notes = 'Notes can be up to 2,000 characters.'
  return errs
}

function toInput(f: FormState): EmployeeInput {
  return {
    full_name: f.full_name.trim(),
    email: f.email.trim(),
    role_title: f.role_title.trim(),
    department: f.department.trim(),
    site_id: f.site_id || null,
    status: f.status,
    hired_on: f.hired_on || null,
    phone: f.phone.trim(),
    notes: f.notes.trim(),
  }
}

function describedBy(id: string, help?: string, error?: string): string | undefined {
  const ids = [help ? `${id}-help` : '', error ? `${id}-err` : ''].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

function FieldShell(props: { id: string; label: string; help?: string; error?: string; children: ReactNode }) {
  const { id, label, help, error, children } = props
  return (
    <div className="ax-field">
      <label className="ax-label" htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span className="ax-emp-invalid" id={`${id}-err`}>{error}</span>
      ) : help ? (
        <span className="ax-emp-help" id={`${id}-help`}>{help}</span>
      ) : null}
    </div>
  )
}

export function EmployeesPanel(props: { sites: Site[]; onEmail: (to: string) => void }) {
  const { sites, onEmail } = props
  const reduce = useReducedMotion() === true
  const searchId = useId()
  const deptListId = useId()

  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | EmployeeStatus>('all')
  const [deptFilter, setDeptFilter] = useState('all')
  const [drawer, setDrawer] = useState<DrawerState | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      setEmployees(await api.listEmployees())
    } catch (err) {
      setLoadError(messageOf(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const siteNames = useMemo(() => new Map(sites.map(s => [s.id, s.name])), [sites])
  // The built-in website form is not a database site, so employees cannot be assigned to it.
  const assignableSites = useMemo(() => sites.filter(s => s.id !== WEBSITE_SITE_ID), [sites])

  const departments = useMemo(
    () =>
      Array.from(new Set(employees.map(e => e.department?.trim() ?? '').filter(Boolean))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [employees],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return employees.filter(e => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false
      if (deptFilter !== 'all' && (e.department ?? '') !== deptFilter) return false
      if (!q) return true
      return [e.full_name, e.email, e.role_title ?? '', e.department ?? '', e.phone ?? ''].some(v =>
        v.toLowerCase().includes(q),
      )
    })
  }, [employees, query, statusFilter, deptFilter])

  const openDrawer = (next: DrawerState, trigger: HTMLElement | null) => {
    triggerRef.current = trigger
    setActionError(null)
    setDrawer(next)
  }

  const closeDrawer = useCallback(() => {
    setDrawer(null)
    requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  const onSaved = (saved: Employee, mode: 'create' | 'edit') => {
    setEmployees(prev =>
      mode === 'create' ? [saved, ...prev] : prev.map(x => (x.id === saved.id ? saved : x)),
    )
    closeDrawer()
  }

  const remove = async (emp: Employee) => {
    setBusyId(emp.id)
    setActionError(null)
    try {
      await api.deleteEmployee(emp.id)
      setEmployees(prev => prev.filter(x => x.id !== emp.id))
      setConfirmId(null)
    } catch (err) {
      setActionError(messageOf(err))
    } finally {
      setBusyId(null)
    }
  }

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('all')
    setDeptFilter('all')
  }

  const hasFilters = query.trim() !== '' || statusFilter !== 'all' || deptFilter !== 'all'
  const item = itemVariants(reduce)

  return (
    <section aria-labelledby="ax-emp-title">
      <div className="ax-panel-head">
        <div>
          <h2 id="ax-emp-title" className="ax-panel-title">Employees</h2>
          <p className="ax-sub">Staff records for your team. Contact details are encrypted at rest.</p>
        </div>
      </div>

      <div className="ax-emp-toolbar">
        <div className="ax-emp-search">
          <label className="sr-only" htmlFor={searchId}>Search employees</label>
          <Search size={16} {...ICON} aria-hidden="true" />
          <input
            id={searchId}
            className="ax-input"
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search name, email, role, phone"
          />
        </div>
        <div>
          <label className="sr-only" htmlFor={`${searchId}-status`}>Filter by status</label>
          <select
            id={`${searchId}-status`}
            className="ax-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as 'all' | EmployeeStatus)}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="on_leave">On leave</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor={`${searchId}-dept`}>Filter by department</label>
          <select
            id={`${searchId}-dept`}
            className="ax-select"
            value={deptFilter}
            onChange={e => setDeptFilter(e.target.value)}
          >
            <option value="all">All departments</option>
            {departments.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          className="ax-btn ax-btn--primary"
          onClick={e => openDrawer({ mode: 'create' }, e.currentTarget)}
        >
          <Plus size={16} {...ICON} aria-hidden="true" />
          Add employee
        </button>
      </div>

      {actionError && <div className="ax-error ax-panel-err" role="alert">{actionError}</div>}

      {loading && (
        <ul className="ax-emp-grid" aria-busy="true" aria-label="Loading employees">
          {[0, 1, 2, 3].map(i => (
            <li key={i} className="ax-card ax-emp-card">
              <div className="ax-skeleton ax-emp-skel" />
            </li>
          ))}
        </ul>
      )}

      {!loading && loadError && (
        <div className="ax-error ax-panel-err-row" role="alert">
          <span>Could not load employees. {loadError}</span>
          <button type="button" className="ax-btn" onClick={() => void load()}>Retry</button>
        </div>
      )}

      {!loading && !loadError && employees.length === 0 && (
        <div className="ax-card ax-emp-empty">
          <div className="ax-emp-empty-icon" aria-hidden="true">
            <Users size={24} {...ICON} />
          </div>
          <h3>No employees yet</h3>
          <p>Add your team here to track roles, sites and contact details in one place.</p>
          <button
            type="button"
            className="ax-btn ax-btn--primary"
            onClick={e => openDrawer({ mode: 'create' }, e.currentTarget)}
          >
            <Plus size={16} {...ICON} aria-hidden="true" />
            Add your first employee
          </button>
        </div>
      )}

      {!loading && !loadError && employees.length > 0 && filtered.length === 0 && (
        <div className="ax-card ax-emp-empty">
          <h3>No one matches these filters</h3>
          <p>Try a different search term, or clear the filters to see everyone.</p>
          <button type="button" className="ax-btn" onClick={clearFilters}>Clear filters</button>
        </div>
      )}

      {!loading && !loadError && filtered.length > 0 && (
        <>
          <p className="ax-emp-count" aria-live="polite">
            Showing {filtered.length} of {employees.length} {employees.length === 1 ? 'employee' : 'employees'}
            {hasFilters ? ' (filtered)' : ''}
          </p>
          <motion.ul
            className="ax-emp-grid"
            variants={listVariants}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
          >
            {filtered.map(e => (
              <motion.li key={e.id} variants={item} className="ax-card ax-emp-card">
                <div className="ax-emp-top">
                  <span className="ax-emp-avatar" aria-hidden="true">{initialsFor(e.full_name)}</span>
                  <div className="ax-emp-id">
                    <p className="ax-emp-name">{e.full_name}</p>
                    <p className="ax-emp-role">{e.role_title || 'No role set'}</p>
                  </div>
                  <span className={STATUS_BADGE[e.status]}>{STATUS_LABEL[e.status]}</span>
                </div>

                <dl className="ax-emp-meta">
                  <div>
                    <dt>Department</dt>
                    <dd>{e.department || 'None'}</dd>
                  </div>
                  <div>
                    <dt>Site</dt>
                    <dd>
                      {e.site_id ? (siteNames.get(e.site_id) ?? 'Unknown site') : 'Unassigned'}
                    </dd>
                  </div>
                  <div className="ax-emp-wide">
                    <dt>Email</dt>
                    <dd>{e.email}</dd>
                  </div>
                  <div className="ax-emp-wide">
                    <dt>Phone</dt>
                    <dd>{e.phone || 'None'}</dd>
                  </div>
                </dl>

                <div className="ax-emp-actions">
                  {confirmId === e.id ? (
                    <div className="ax-emp-confirm" role="group" aria-label={`Confirm delete ${e.full_name}`}>
                      <span>Delete {e.full_name}? This cannot be undone.</span>
                      <button
                        type="button"
                        className="ax-btn"
                        onClick={() => setConfirmId(null)}
                        disabled={busyId === e.id}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="ax-btn ax-btn--danger"
                        onClick={() => void remove(e)}
                        disabled={busyId === e.id}
                        aria-busy={busyId === e.id}
                      >
                        {busyId === e.id ? (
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
                      <button type="button" className="ax-btn" onClick={() => onEmail(e.email)}>
                        <Mail size={14} {...ICON} aria-hidden="true" />
                        Send email
                      </button>
                      <button
                        type="button"
                        className="ax-btn"
                        onClick={ev => openDrawer({ mode: 'edit', employee: e }, ev.currentTarget)}
                      >
                        <Pencil size={14} {...ICON} aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        className="ax-btn ax-btn--danger"
                        onClick={() => {
                          setActionError(null)
                          setConfirmId(e.id)
                        }}
                        aria-label={`Delete ${e.full_name}`}
                      >
                        <Trash2 size={14} {...ICON} aria-hidden="true" />
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </>
      )}

      <AnimatePresence>
        {drawer && (
          <EmployeeDrawer
            key={drawer.mode === 'edit' ? drawer.employee.id : 'create'}
            state={drawer}
            sites={assignableSites}
            departments={departments}
            reduce={reduce}
            deptListId={deptListId}
            onClose={closeDrawer}
            onSaved={onSaved}
          />
        )}
      </AnimatePresence>
    </section>
  )
}

type DrawerProps = {
  state: DrawerState
  sites: Site[]
  departments: string[]
  reduce: boolean
  deptListId: string
  onClose: () => void
  onSaved: (saved: Employee, mode: 'create' | 'edit') => void
}

function EmployeeDrawer({ state, sites, departments, reduce, deptListId, onClose, onSaved }: DrawerProps) {
  const uid = useId()
  const titleId = `${uid}-title`
  const isEdit = state.mode === 'edit'
  const employee = state.mode === 'edit' ? state.employee : undefined

  const [form, setForm] = useState<FormState>(() => toForm(employee))
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    firstFieldRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, saving])

  const errors = validate(form)
  const shownError = (field: FormField) => (submitted || touched[field] ? errors[field] : undefined)
  const markTouched = (field: FormField) => setTouched(t => ({ ...t, [field]: true }))
  const set = <K extends FormField>(field: K, value: FormState[K]) =>
    setForm(prev => ({ ...prev, [field]: value }))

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
    if (saving) return
    setSubmitted(true)
    setSaveError(null)
    if (Object.keys(errors).length > 0) {
      panelRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setSaving(true)
    try {
      const input = toInput(form)
      const saved =
        employee && isEdit
          ? await api.updateEmployee(employee.id, input)
          : await api.createEmployee(input)
      onSaved(saved, isEdit ? 'edit' : 'create')
    } catch (err) {
      setSaveError(messageOf(err))
    } finally {
      setSaving(false)
    }
  }

  const fieldProps = (field: FormField, id: string, help?: string) => {
    const error = shownError(field)
    return {
      id,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy(id, help, error),
    }
  }

  return (
    <>
      <motion.div
        className="ax-emp-scrim"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.2 }}
        onClick={() => {
          if (!saving) onClose()
        }}
      />
      <motion.aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ax-emp-drawer"
        initial={{ x: reduce ? 0 : '100%', opacity: reduce ? 1 : 0.6 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: reduce ? 0 : '100%', opacity: reduce ? 1 : 0.6 }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 30 }}
        onKeyDown={onTrapFocus}
      >
        <div className="ax-emp-drawer-head">
          <div>
            <h2 id={titleId}>{isEdit ? 'Edit employee' : 'Add employee'}</h2>
            <p className="ax-sub">
              {isEdit ? 'Changes save to the employee record.' : 'Fields marked as required must be filled in before saving.'}
            </p>
          </div>
          <button
            type="button"
            className="ax-btn ax-emp-icon-btn"
            style={{ minHeight: 36, width: 36, padding: 0 }}
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
          >
            <X size={16} {...ICON} aria-hidden="true" />
          </button>
        </div>

        <form className="ax-emp-form" onSubmit={onSubmit} noValidate>
          <div className="ax-emp-drawer-body">
            <FieldShell
              id={`${uid}-name`}
              label="Full name (required)"
              error={shownError('full_name')}
            >
              <input
                {...fieldProps('full_name', `${uid}-name`)}
                ref={firstFieldRef}
                className="ax-input"
                type="text"
                autoComplete="name"
                value={form.full_name}
                onChange={e => set('full_name', e.target.value)}
                onBlur={() => markTouched('full_name')}
                aria-required="true"
              />
            </FieldShell>

            <FieldShell
              id={`${uid}-email`}
              label="Email (required)"
              help="Used when you choose Send email on this employee."
              error={shownError('email')}
            >
              <input
                {...fieldProps('email', `${uid}-email`, 'Used when you choose Send email on this employee.')}
                className="ax-input"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={form.email}
                onChange={e => set('email', e.target.value)}
                onBlur={() => markTouched('email')}
                aria-required="true"
              />
            </FieldShell>

            <div className="ax-emp-row2">
              <FieldShell id={`${uid}-role`} label="Role">
                <input
                  id={`${uid}-role`}
                  className="ax-input"
                  type="text"
                  value={form.role_title}
                  onChange={e => set('role_title', e.target.value)}
                />
              </FieldShell>
              <FieldShell id={`${uid}-dept`} label="Department" help="Pick an existing one or type a new name.">
                <input
                  id={`${uid}-dept`}
                  className="ax-input"
                  type="text"
                  list={deptListId}
                  value={form.department}
                  onChange={e => set('department', e.target.value)}
                />
                <datalist id={deptListId}>
                  {departments.map(d => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </FieldShell>
            </div>

            <div className="ax-emp-row2">
              <FieldShell id={`${uid}-site`} label="Site">
                <select
                  id={`${uid}-site`}
                  className="ax-select"
                  value={form.site_id}
                  onChange={e => set('site_id', e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {sites.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </FieldShell>
              <FieldShell id={`${uid}-status`} label="Status">
                <select
                  id={`${uid}-status`}
                  className="ax-select"
                  value={form.status}
                  onChange={e => set('status', e.target.value as EmployeeStatus)}
                >
                  <option value="active">Active</option>
                  <option value="on_leave">On leave</option>
                  <option value="inactive">Inactive</option>
                </select>
              </FieldShell>
            </div>

            <div className="ax-emp-row2">
              <FieldShell id={`${uid}-hired`} label="Hired on" help="Leave blank if unknown.">
                <input
                  id={`${uid}-hired`}
                  className="ax-input"
                  type="date"
                  value={form.hired_on}
                  onChange={e => set('hired_on', e.target.value)}
                />
              </FieldShell>
              <FieldShell
                id={`${uid}-phone`}
                label="Phone"
                help={ENCRYPTED_NOTE}
                error={shownError('phone')}
              >
                <input
                  {...fieldProps('phone', `${uid}-phone`, ENCRYPTED_NOTE)}
                  className="ax-input"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={e => set('phone', e.target.value)}
                  onBlur={() => markTouched('phone')}
                />
              </FieldShell>
            </div>

            <FieldShell
              id={`${uid}-notes`}
              label="Private notes"
              help={ENCRYPTED_NOTE}
              error={shownError('notes')}
            >
              <textarea
                {...fieldProps('notes', `${uid}-notes`, ENCRYPTED_NOTE)}
                className="ax-textarea"
                style={{ minHeight: 110 }}
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                onBlur={() => markTouched('notes')}
              />
            </FieldShell>
          </div>

          <div className="ax-emp-drawer-foot">
            {saveError && <div className="ax-error" role="alert">{saveError}</div>}
            <div className="ax-emp-btns">
              <button type="button" className="ax-btn" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="ax-btn ax-btn--primary" disabled={saving} aria-busy={saving}>
                {saving ? (
                  <>
                    <LoaderCircle size={14} {...ICON} className="ax-panel-spin" aria-hidden="true" />
                    Saving
                  </>
                ) : isEdit ? (
                  'Save changes'
                ) : (
                  'Add employee'
                )}
              </button>
            </div>
          </div>
        </form>
      </motion.aside>
    </>
  )
}
