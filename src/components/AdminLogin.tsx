import { useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import '../styles/Admin.css'

const supabaseUrl = import.meta.env['VITE_SUPABASE_URL'] as unknown as string || ''
const supabaseKey = import.meta.env['VITE_SUPABASE_KEY'] as unknown as string || ''

let supabase: any = null
if (supabaseUrl && supabaseKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey)
  } catch (err) {
    console.error('Failed to initialize Supabase:', err)
  }
}

interface AdminLoginProps {
  onLoginSuccess: (session: any) => void
}

export function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!supabase) {
      setError('Admin access requires Supabase configuration. Set VITE_SUPABASE_URL and VITE_SUPABASE_KEY environment variables.')
      setLoading(false)
      return
    }

    try {
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          setError(error.message)
          setLoading(false)
          return
        }

        if (data.session) {
          onLoginSuccess(data.session)
        }
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        })

        if (error) {
          setError(error.message)
          setLoading(false)
          return
        }

        if (data.session) {
          onLoginSuccess(data.session)
        } else {
          setError('Check your email to confirm signup')
        }
      }
    } catch (err) {
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login-container">
        <div className="admin-header">
          <div className="admin-logo">
            <span className="dot" />
            EPC GROUP
          </div>
          <p className="admin-subtitle">Admin Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="admin-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@epc-group.dev"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={loading}
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? (
              <>
                <span className="spinner-small"></span>
                {mode === 'login' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : mode === 'login' ? (
              <>
                <span className="dot" />
                Sign In
              </>
            ) : (
              <>
                <span className="dot" />
                Create Account
              </>
            )}
          </button>
        </form>

        <div className="auth-toggle">
          <p>
            {mode === 'login'
              ? "Don't have an account? "
              : 'Already have an account? '}
            <button
              type="button"
              className="toggle-btn"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login')
                setError('')
              }}
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>

        <div className="admin-info">
          <p className="mono">
            🔒 Secure access only. Contact admin for credentials.
          </p>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin
