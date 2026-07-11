import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap } from 'lucide-react'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api'
import { extractApiError } from '../utils'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const navigate = useNavigate()
  const setAuth = useAuthStore(s => s.setAuth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authApi.login(email, password)
      setAuth(res.user, res.accessToken, res.refreshToken)
      toast.success(`Welcome back, ${res.user.firstName}!`)
      navigate('/')
    } catch (err) {
      setError(extractApiError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--ink-950)',
    }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 16px' }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--signal-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
            <Zap size={26} color="#fff" fill="#fff" />
          </div>
          <h1 style={{ color: '#fff', fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>GizmoCRM</h1>
          <p style={{ color: 'var(--ink-300)', fontSize: 13.5, marginTop: 4 }}>Sign in to your workspace</p>
        </div>

        <div className="card" style={{ padding: '32px 28px' }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="field-label">Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com" required autoFocus className="input"
              />
            </div>
            <div>
              <label className="field-label">Password</label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••" required className="input"
              />
            </div>

            {error && (
              <div style={{ background: 'var(--bad-100)', border: '1px solid var(--bad-500)33', borderRadius: 8, padding: '10px 14px', color: 'var(--bad-600)', fontSize: 13 }}>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ marginTop: 4 }}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div style={{ marginTop: 20, padding: 14, background: 'var(--paper-50)', borderRadius: 8, fontSize: 12, color: 'var(--ink-600)', lineHeight: 1.7 }}>
            <strong>Demo accounts:</strong><br />
            admin@gizmocrm.com / Admin@1234<br />
            manager@gizmocrm.com / Manager@1234<br />
            sales@gizmocrm.com / Sales@1234
          </div>
        </div>
      </div>
    </div>
  )
}
