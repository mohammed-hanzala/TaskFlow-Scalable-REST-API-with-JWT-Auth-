import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api'
import toast from 'react-hot-toast'

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState([])

  const handleChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
    setErrors([])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setErrors([])
    try {
      const res = await authAPI.register(form)
      const { token, user } = res.data.data
      login(token, user)
      toast.success(`Account created! Welcome, ${user.name} 🎉`)
      navigate('/dashboard')
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed'
      const errs = err.response?.data?.errors || []
      setErrors(errs.length ? errs : [msg])
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const strength = (() => {
    const p = form.password
    if (!p) return null
    if (p.length < 6) return { label: 'Weak', color: 'var(--accent-red)', w: '30%' }
    if (p.length < 8 || !/[A-Z]/.test(p) || !/\d/.test(p))
      return { label: 'Fair', color: 'var(--accent-yellow)', w: '60%' }
    return { label: 'Strong', color: 'var(--accent-green)', w: '100%' }
  })()

  return (
    <div className="auth-page">
      <div className="auth-box">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <span className="auth-logo-text">TaskFlow</span>
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Join TaskFlow — free forever</p>

        {errors.length > 0 && (
          <div style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', borderRadius: 8, padding: '12px 16px', marginBottom: 16 }}>
            {errors.map((e, i) => (
              <p key={i} style={{ color: 'var(--accent-red)', fontSize: 13, margin: '2px 0' }}>⚠ {e}</p>
            ))}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full name</label>
            <input className="form-input" type="text" name="name" placeholder="John Doe"
              value={form.name} onChange={handleChange} required disabled={loading} />
          </div>
          <div className="form-group">
            <label className="form-label">Email address</label>
            <input className="form-input" type="email" name="email" placeholder="john@example.com"
              value={form.email} onChange={handleChange} required disabled={loading} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="form-input" type="password" name="password" placeholder="Min 8 chars, 1 uppercase, 1 number"
              value={form.password} onChange={handleChange} required disabled={loading} />
            {strength && (
              <div style={{ marginTop: 6 }}>
                <div style={{ height: 3, background: 'var(--border)', borderRadius: 99 }}>
                  <div style={{ width: strength.w, height: '100%', background: strength.color, borderRadius: 99, transition: 'all 0.3s ease' }} />
                </div>
                <span style={{ fontSize: 11, color: strength.color, fontWeight: 600 }}>{strength.label} password</span>
              </div>
            )}
          </div>
          <button className="btn btn-primary btn-lg btn-full" type="submit" disabled={loading}>
            {loading ? <><div className="spinner" />&nbsp;Creating account...</> : 'Create Account →'}
          </button>
        </form>

        <p className="auth-link" style={{ marginTop: 20 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
