import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import App from './App.jsx'
import { AdminLogin } from './components/AdminLogin'
import { AdminDashboard } from './components/AdminDashboard'
import { supabase } from './lib/supabase.js'

export default function SiteRouter() {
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
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => {
      listener.subscription.unsubscribe()
      window.removeEventListener('hashchange', updateRoute)
    }
  }, [])

  useEffect(() => {
    if (!session || !supabase) {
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
  }, [session])

  if (!adminRoute) return <App />
  if (checking) return <div className="admin-login">Checking access…</div>
  if (!session) return <AdminLogin onLoginSuccess={setSession} />
  if (adminAccess === null) return <div className="admin-login">Checking admin access…</div>
  if (!adminAccess) return <div className="admin-login"><div className="admin-login-container"><h1>Access restricted</h1><p>{accessError || 'This account has not been granted access to contact responses.'}</p><button className="admin-link-button" onClick={async () => { await supabase?.auth.signOut(); setSession(null) }}>Sign out</button></div></div>
  return <AdminDashboard onLogout={async () => { await supabase?.auth.signOut(); setSession(null) }} />
}
