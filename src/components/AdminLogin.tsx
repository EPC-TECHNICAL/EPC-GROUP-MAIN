import { useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.js'
import '../styles/Admin.css'

export function AdminLogin({ onLoginSuccess }: { onLoginSuccess: (session: Session) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) {
      setError('Admin access requires Supabase configuration.')
      return
    }
    setLoading(true)
    setError('')
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (signInError) {
      setError(signInError.message)
    } else if (data.session) {
      onLoginSuccess(data.session)
    }
  }

  return <div className="admin-login"><div className="admin-login-container">
    <div className="admin-header"><a className="admin-logo" href="/"><img src="/images/epc-logo.png" alt="EPC Group" /></a><p className="admin-subtitle">Admin portal</p></div>
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="form-group"><label htmlFor="admin-email">Email</label><input id="admin-email" type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required disabled={loading} /></div>
      <div className="form-group"><label htmlFor="admin-password">Password</label><input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required disabled={loading} /></div>
      {error && <p className="error-message" role="alert">{error}</p>}
      <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
    </form>
    <div className="admin-info"><p>Contact your administrator for access.</p></div>
  </div></div>
}

export default AdminLogin
