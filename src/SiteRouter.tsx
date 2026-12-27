import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import App from './App.jsx'
import { AdminLogin } from './components/AdminLogin'
import { AdminShell } from './components/admin/AdminShell'
import { supabase } from './lib/supabase.js'
import './styles/admin/tokens.css'

function Splash({ title, text, action }: { title: string; text?: string; action?: { label: string; run: () => void } }) {
  return <div className="ax" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
    <div style={{ maxWidth: 420 }}>
      <h1 className="ax-h1" style={{ fontSize: 28 }}>{title}</h1>
      {text && <p className="ax-sub" style={{ margin: '12px auto 22px' }}>{text}</p>}
      {action && <button type="button" className="ax-btn ax-btn--primary" onClick={action.run}>{action.label}</button>}
    </div>
  </div>
}

const DEMO = import.meta.env.VITE_DEMO_MODE === 'true'

export default function SiteRouter() {
  const [demoIn, setDemoIn] = useState(() => DEMO && new URLSearchParams(window.location.search).has('autologin'))
  const [adminRoute, setAdminRoute] = useState(window.location.hash === '#/admin')
  const [session, setSession] = useState<Session | null>(null)
  const [checking, setChecking] = useState(true)
  const [adminAccess, setAdminAccess] = useState<boolean | null>(null)
  const [accessError, setAccessError] = useState('')

  useEffect(() => {
    const updateRoute = () => setAdminRoute(window.location.hash === '#/admin')
    window.addEventListener('hashchange', updateRoute)
    if (!supabase) {
      setChecking(false)
      return () => window.removeEventListener('hashchange', updateRoute)
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setChecking(false)
    }).catch(() => setChecking(false))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      // Returning from Google (PKCE): land on the admin route and drop the ?code= param.
      if (nextSession && sessionStorage.getItem('epc-admin-after-login')) {
        sessionStorage.removeItem('epc-admin-after-login')
        window.history.replaceState(null, '', '/#/admin')
        setAdminRoute(true)
      }
    })
    return () => {
      listener.subscription.unsubscribe()
      window.removeEventListener('hashchange', updateRoute)
    }
  }, [])

  // Keyed on the user id, not the session object: token refreshes must not re-run the check
  // (that would unmount the admin shell and lose unsaved state such as a one-time API key reveal).
  const userId = session?.user.id ?? null
  useEffect(() => {
    if (!userId || !supabase) {
      setAdminAccess(null)
      return
    }
    let active = true
    setAdminAccess(null)
    setAccessError('')
    supabase.rpc('is_epc_admin').then(({ data, error }) => {
      if (!active) return
      if (error) {
        setAccessError('Admin access could not be checked. Please ask your administrator to complete the database setup.')
        setAdminAccess(false)
      } else {
        setAdminAccess(data === true)
      }
    }, () => {
      if (active) {
        setAccessError('Admin access could not be checked. Please try again later.')
        setAdminAccess(false)
      }
    })
    return () => { active = false }
  }, [userId])

  const logout = async () => { await supabase?.auth.signOut(); setSession(null) }

  if (!adminRoute) return <App />
  if (DEMO) return demoIn
    ? <AdminShell email="owner@epcgroup.example" onLogout={() => setDemoIn(false)} />
    : <AdminLogin onLoginSuccess={() => undefined} onDemo={() => setDemoIn(true)} />
  if (checking) return <Splash title="Checking access" />
  if (!session) return <AdminLogin onLoginSuccess={setSession} />
  if (adminAccess === null) return <Splash title="Checking admin access" />
  if (!adminAccess) return <Splash title="Access restricted" text={accessError || 'This account has not been approved for the admin console. Ask the owner to add it.'} action={{ label: 'Sign out', run: logout }} />
  return <AdminShell email={session.user.email ?? 'Signed in'} onLogout={logout} />
}
