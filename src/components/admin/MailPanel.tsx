import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { LoaderCircle, Send } from 'lucide-react'
import { api } from '../../lib/api'
import type { Employee } from '../../lib/types'
import '../../styles/admin/panels.css'

const ICON = { strokeWidth: 1.75 } as const
const EASE = [0.16, 1, 0.3, 1] as const
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_SUBJECT = 200
const MAX_BODY = 20000

type Touched = { to?: boolean; subject?: boolean; body?: boolean }
type Result = { kind: 'ok' | 'error'; text: string } | null

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : 'The message could not be sent. Please try again.'
}

export function MailPanel(props: { initialTo?: string }) {
  const { initialTo } = props
  const reduce = useReducedMotion() === true
  const uid = useId()
  const toId = `${uid}-to`
  const subjectId = `${uid}-subject`
  const bodyId = `${uid}-body`
  const counterId = `${uid}-count`
  const listId = `${uid}-suggestions`

  const [to, setTo] = useState(initialTo ?? '')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [employees, setEmployees] = useState<Employee[]>([])
  const [touched, setTouched] = useState<Touched>({})
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result>(null)

  // Prefill the recipient whenever the parent asks for a different one.
  useEffect(() => {
    if (initialTo) {
      setTo(initialTo)
      setResult(null)
    }
  }, [initialTo])

  // Recipient suggestions are optional: if the list cannot load, the field still works as plain email input.
  useEffect(() => {
    let alive = true
    api
      .listEmployees()
      .then(list => {
        if (alive) setEmployees(list)
      })
      .catch(() => {
        /* suggestions are optional */
      })
    return () => {
      alive = false
    }
  }, [])

  const toTrim = to.trim()
  const subjectTrim = subject.trim()
  const bodyTrim = body.trim()

  const errors = {
    to: !toTrim
      ? 'Enter a recipient email address.'
      : !EMAIL_RE.test(toTrim)
        ? 'Enter a valid email address, such as name@company.com.'
        : undefined,
    subject: !subjectTrim
      ? 'Add a subject line.'
      : subjectTrim.length > MAX_SUBJECT
        ? `Keep the subject under ${MAX_SUBJECT} characters.`
        : undefined,
    body: !bodyTrim
      ? 'Write a message before sending.'
      : body.length > MAX_BODY
        ? `Keep the message under ${MAX_BODY.toLocaleString()} characters.`
        : undefined,
  }
  const valid = !errors.to && !errors.subject && !errors.body

  const shown = (field: keyof Touched) => (submitted || touched[field] ? errors[field] : undefined)
  const markTouched = (field: keyof Touched) => setTouched(t => ({ ...t, [field]: true }))

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitted(true)
    setResult(null)
    if (!valid) {
      document.getElementById(errors.to ? toId : errors.subject ? subjectId : bodyId)?.focus()
      return
    }
    if (sending) return
    setSending(true)
    try {
      await api.sendMail({ to: toTrim, subject: subjectTrim, body: bodyTrim })
      setTo('')
      setSubject('')
      setBody('')
      setTouched({})
      setSubmitted(false)
      setResult({ kind: 'ok', text: `Message sent to ${toTrim}.` })
    } catch (err) {
      setResult({ kind: 'error', text: messageOf(err) })
    } finally {
      setSending(false)
    }
  }

  const near = body.length > MAX_BODY * 0.9

  return (
    <motion.section
      className="ax-mail-wrap"
      aria-labelledby={`${uid}-title`}
      initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.45, ease: EASE }}
    >
      <div className="ax-panel-head">
        <div>
          <h2 id={`${uid}-title`} className="ax-panel-title">Mail</h2>
          <p className="ax-sub">Send a message to an employee or any email address.</p>
        </div>
      </div>

      <form className="ax-card ax-mail-card" onSubmit={onSubmit} noValidate aria-busy={sending}>
        <div className="ax-field">
          <label className="ax-label" htmlFor={toId}>To</label>
          <input
            id={toId}
            className="ax-input"
            type="email"
            inputMode="email"
            autoComplete="off"
            list={listId}
            value={to}
            onChange={e => {
              setTo(e.target.value)
              setResult(null)
            }}
            onBlur={() => markTouched('to')}
            aria-required="true"
            aria-invalid={shown('to') ? true : undefined}
            aria-describedby={shown('to') ? `${toId}-err` : `${toId}-help`}
          />
          <datalist id={listId}>
            {employees.map(emp => (
              <option key={emp.id} value={emp.email}>{emp.full_name}</option>
            ))}
          </datalist>
          {shown('to') ? (
            <span className="ax-mail-invalid" id={`${toId}-err`}>{errors.to}</span>
          ) : (
            <span className="ax-mail-help" id={`${toId}-help`}>
              Start typing to pick an employee, or enter any address.
            </span>
          )}
        </div>

        <div className="ax-field">
          <label className="ax-label" htmlFor={subjectId}>Subject</label>
          <input
            id={subjectId}
            className="ax-input"
            type="text"
            maxLength={MAX_SUBJECT + 50}
            value={subject}
            onChange={e => {
              setSubject(e.target.value)
              setResult(null)
            }}
            onBlur={() => markTouched('subject')}
            aria-required="true"
            aria-invalid={shown('subject') ? true : undefined}
            aria-describedby={shown('subject') ? `${subjectId}-err` : undefined}
          />
          {shown('subject') && (
            <span className="ax-mail-invalid" id={`${subjectId}-err`}>{errors.subject}</span>
          )}
        </div>

        <div className="ax-field">
          <label className="ax-label" htmlFor={bodyId}>Message</label>
          <textarea
            id={bodyId}
            className="ax-textarea ax-mail-textarea"
            maxLength={MAX_BODY}
            value={body}
            onChange={e => {
              setBody(e.target.value)
              setResult(null)
            }}
            onBlur={() => markTouched('body')}
            aria-required="true"
            aria-invalid={shown('body') ? true : undefined}
            aria-describedby={`${counterId}${shown('body') ? ` ${bodyId}-err` : ''}`}
          />
          <div className="ax-mail-counter">
            <span id={`${bodyId}-err`}>
              {shown('body') ? <span className="ax-mail-invalid">{errors.body}</span> : null}
            </span>
            <span id={counterId} className={near ? 'ax-mail-counter--near' : undefined} aria-live="off">
              {body.length.toLocaleString()} / {MAX_BODY.toLocaleString()} characters
            </span>
          </div>
        </div>

        {result && (
          <div
            className={result.kind === 'ok' ? 'ax-ok ax-mail-result' : 'ax-error ax-mail-result'}
            role={result.kind === 'ok' ? 'status' : 'alert'}
          >
            {result.text}
          </div>
        )}

        <div className="ax-mail-foot">
          <p className="ax-mail-hint">Your form is kept if sending fails.</p>
          <button
            type="submit"
            className="ax-btn ax-btn--primary"
            disabled={sending || !valid}
            aria-busy={sending}
          >
            {sending ? (
              <>
                <LoaderCircle size={15} {...ICON} className="ax-panel-spin" aria-hidden="true" />
                Sending
              </>
            ) : (
              <>
                <Send size={15} {...ICON} aria-hidden="true" />
                Send email
              </>
            )}
          </button>
        </div>
      </form>
    </motion.section>
  )
}
