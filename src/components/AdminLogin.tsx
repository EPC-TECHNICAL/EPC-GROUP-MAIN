import { useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, type Variants } from 'motion/react'
import { Eye, EyeOff } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import '../styles/admin/tokens.css'
import '../styles/admin/login.css'

const EASE = [0.16, 1, 0.3, 1] as const
const GOOGLE_ERROR = 'Google sign-in could not start. Please try again.'
const PASSWORD_ERROR = 'We could not sign you in with those details. Check them and try again.'
const GENERIC_ERROR = 'Sign in is unavailable right now. Please try again.'
const CONFIG_NOTICE = 'Sign-in is not set up in this environment yet. Add the Supabase project settings and reload the page.'

type Notice = { message: string; id: number } | null

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'

export function AdminLogin({ onLoginSuccess, onDemo }: { onLoginSuccess: (session: Session) => void; onDemo?: () => void }) {
  const reduce = useReducedMotion()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [googleBusy, setGoogleBusy] = useState(false)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const noticeSeq = useRef(0)

  const busy = googleBusy || passwordBusy
  const unavailable = !supabase && !DEMO

  // Pointer-follow glow: motion values, not React state, so moving the pointer never re-renders.
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const glow = useMotionTemplate`radial-gradient(280px circle at ${pointerX}px ${pointerY}px, rgb(91 214 154 / 0.55), transparent 70%)`

  // Motion variants. Reduced motion keeps the same tree but removes all movement.
  const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.07, delayChildren: 0.2 } },
  }
  const copy: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
  }
  const item: Variants = reduce
    ? { hidden: { opacity: 1, y: 0 }, show: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: 14 },
        show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
      }

  function fail(message: string) {
    noticeSeq.current += 1
    setNotice({ message, id: noticeSeq.current })
  }

  function handleCardPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (reduce) return
    const rect = event.currentTarget.getBoundingClientRect()
    pointerX.set(event.clientX - rect.left)
    pointerY.set(event.clientY - rect.top)
  }

  async function handleGoogle() {
    if (DEMO && onDemo) { onDemo(); return }
    if (!supabase || busy) return
    setGoogleBusy(true)
    setNotice(null)
    try {
      // PKCE returns ?code= on the site root; SiteRouter sends the user back to /#/admin afterwards.
      sessionStorage.setItem('epc-admin-after-login', '1')
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin + '/' },
      })
      if (error) {
        fail(GOOGLE_ERROR)
        setGoogleBusy(false)
      }
      // On success the browser leaves for Google, so the busy state stays on.
    } catch {
      fail(GOOGLE_ERROR)
      setGoogleBusy(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (DEMO && onDemo) { onDemo(); return }
    if (!supabase || busy) return
    setPasswordBusy(true)
    setNotice(null)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error || !data.session) {
        fail(error ? PASSWORD_ERROR : GENERIC_ERROR)
      } else {
        onLoginSuccess(data.session)
      }
    } catch {
      fail(GENERIC_ERROR)
    } finally {
      setPasswordBusy(false)
    }
  }

  return (
    <div className="ax ax-login">
      <section className="ax-login__hero" aria-label="EPC Group">
        <motion.img
          className="ax-login__photo"
          src="/images/mumbai-skyline.jpg"
          alt=""
          aria-hidden="true"
          initial={reduce ? false : { scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.4, ease: EASE }}
        />
        <div className="ax-login__scrim" aria-hidden="true" />
        <motion.div className="ax-login__hero-body" variants={container} initial="hidden" animate="show">
          <motion.a className="ax-login__logo" href="/" variants={item}>
            <img src="/images/epc-logo.png" alt="EPC Group" />
          </motion.a>
          <motion.div className="ax-login__copy" variants={copy}>
            <h1 className="ax-login__headline">
              <motion.span className="ax-login__line" variants={item}>One console for every</motion.span>
              <motion.span className="ax-login__line" variants={item}>EPC business.</motion.span>
            </h1>
            <motion.p className="ax-login__lede" variants={item}>
              Sign in to manage enquiries, content and staff access across the whole group.
            </motion.p>
          </motion.div>
        </motion.div>
      </section>

      <section className="ax-login__panel">
        <motion.div className="ax-login__card" onPointerMove={handleCardPointerMove}>
          {!reduce && <motion.div className="ax-login__glow" aria-hidden="true" style={{ background: glow }} />}
          <motion.div className="ax-login__content" variants={container} initial="hidden" animate="show">
            <motion.h2 className="ax-login__title" variants={item}>Sign in</motion.h2>

            <motion.div variants={item} style={{ marginTop: 24 }}>
              <motion.button
                type="button"
                className="ax-btn ax-login__google"
                onClick={handleGoogle}
                disabled={busy || unavailable}
                aria-busy={googleBusy}
                whileHover={reduce || busy || unavailable ? undefined : { y: -1 }}
                whileTap={reduce || busy || unavailable ? undefined : { scale: 0.98 }}
              >
                <GoogleMark />
                <span>{googleBusy ? 'Redirecting to Google...' : 'Continue with Google'}</span>
              </motion.button>
            </motion.div>

            <motion.div className="ax-login__divider" variants={item}>
              <span>or sign in with email</span>
            </motion.div>

            <motion.form className="ax-login__form" variants={item} onSubmit={handleSubmit}>
              {unavailable && <p className="ax-login__notice" role="status">{CONFIG_NOTICE}</p>}

              <div className="ax-field">
                <label className="ax-label" htmlFor="admin-email">Email</label>
                <input
                  className="ax-input"
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  required
                  disabled={busy}
                />
              </div>

              <div className="ax-field">
                <label className="ax-label" htmlFor="admin-password">Password</label>
                <div className="ax-login__password">
                  <input
                    className="ax-input"
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    required
                    disabled={busy}
                  />
                  <button
                    type="button"
                    className="ax-login__toggle"
                    onClick={() => setShowPassword(value => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-controls="admin-password"
                    disabled={busy}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="ax-login__alert" role="alert">
                {notice && (
                  <motion.p
                    key={notice.id}
                    className="ax-error"
                    initial={reduce ? false : { x: 0 }}
                    animate={{ x: reduce ? 0 : [0, -6, 6, -4, 4, 0] }}
                    transition={{ duration: 0.42, ease: 'easeInOut' }}
                  >
                    {notice.message}
                  </motion.p>
                )}
              </div>

              <button
                type="submit"
                className="ax-btn ax-btn--primary ax-login__submit"
                disabled={busy || unavailable}
                aria-busy={passwordBusy}
              >
                {passwordBusy ? 'Signing in...' : 'Sign in'}
              </button>
            </motion.form>

            <motion.p className="ax-login__helper" variants={item}>
              Gmail and Google Workspace accounts supported. Only approved staff can enter.
            </motion.p>
          </motion.div>
        </motion.div>
      </section>
    </div>
  )
}

export default AdminLogin
