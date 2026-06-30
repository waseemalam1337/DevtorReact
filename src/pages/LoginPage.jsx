import { useEffect, useState } from 'react'
import { APP_NAME, APP_TAGLINE } from '../constants/app'
import { fetchCurrentUser, login } from '../services/authApi'
import { saveAuth, saveUser } from '../utils/authStorage'
import '../styles/login.css'

const SESSION_EXPIRED_MSG =
  'Your session expired due to inactivity. Please sign in again.'

export default function LoginPage({ onLoginSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('expired') === '1') {
      setWarning(SESSION_EXPIRED_MSG)
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setWarning('')

    const trimmedEmail = email.trim()

    if (!trimmedEmail || !password) {
      setError('Please fill in all fields.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await login(trimmedEmail, password)
      const tokens = saveAuth(response)
      const currentUser = await fetchCurrentUser(tokens)
      saveUser(currentUser)
      onLoginSuccess(currentUser)
    } catch (err) {
      setError(err.message || 'Invalid email or password.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-wrap">
        <div className="login-logo">
          <h1>
            <i className="fa-solid fa-wave-square" aria-hidden="true" />{' '}
            {APP_NAME}
          </h1>
          <p>{APP_TAGLINE}</p>
        </div>

        <div className="login-card">
          <h2>Welcome back</h2>
          <p className="sub">Sign in to your account to continue</p>

          {warning && (
            <div className="warning-msg" role="alert">
              <i className="fa-solid fa-clock" aria-hidden="true" />
              <span>{warning}</span>
            </div>
          )}

          {error && (
            <div className="error-msg" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                className="form-control"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoFocus
                autoComplete="email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <div className="pwd-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  className="form-control"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="pwd-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i
                    className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              style={{ marginTop: 4 }}
              disabled={isSubmitting}
            >
              <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="login-footer">
            Contact your administrator if you need access.
          </div>
        </div>
      </div>
    </div>
  )
}
