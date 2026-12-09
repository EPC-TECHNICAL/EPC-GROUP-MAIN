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
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => {
      listener.subscription.unsubscribe()
      window.removeEventListener('hashchange', updateRoute)
    }
  }, [])

  if (!adminRoute) return <App />
  if (checking) return <div className="admin-login">Checking access…</div>
  if (!session) return <AdminLogin onLoginSuccess={setSession} />
  return <AdminDashboard onLogout={async () => { await supabase?.auth.signOut(); setSession(null) }} />
}
