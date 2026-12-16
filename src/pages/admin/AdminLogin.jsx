
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { motion } from 'motion/react'

import {
  ShieldCheck,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'

import '../../styles/admin.css'

export default function AdminLogin() {
  const {
    signIn,
    isAdmin,
    loading,
    authError,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    setError('')
    setSubmitting(true)

    try {
      await signIn(email, password)
    } catch {
      setError(
        'Unable to sign in. Please check your credentials.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  return (
    <main className="admin-login-page">

      <motion.section
        className="admin-login-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <header className="admin-login-header">

          <div className="admin-brand-icon">
            <ShieldCheck size={32} />
          </div>

          <span className="admin-eyebrow">
            P.D.T. ADMINISTRATION
          </span>

          <h1>Welcome back.</h1>

          <p>Sign in to manage your church.</p>

        </header>

        <form
          className="admin-login-form"
          onSubmit={handleSubmit}
        >
          <div className="admin-field">

            <label htmlFor="admin-email">
              Email address
            </label>

            <div className="admin-input-wrapper">
              <Mail size={18} />

              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="Administrator email"
                autoComplete="username"
                required
              />
            </div>

          </div>

          <div className="admin-field">

            <label htmlFor="admin-password">
              Password
            </label>

            <div className="admin-input-wrapper">
              <LockKeyhole size={18} />

              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="admin-password-toggle"
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={
                  showPassword
                    ? 'Hide password'
                    : 'Show password'
                }
              >
                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>

            </div>
          </div>

          {(error || authError) && (
            <div className="admin-error" role="alert">
              <AlertCircle size={18} />
              <span>{error || authError}</span>
            </div>
          )}

          <button
            type="submit"
            className="admin-primary-button"
            disabled={submitting || loading}
          >
            {submitting || loading ? (
              <>
                <LoaderCircle
                  size={18}
                  className="admin-spinner"
                />
                Verifying access...
              </>
            ) : (
              <>
                Secure Sign In
                <ArrowRight size={18} />
              </>
            )}
          </button>

        </form>

        <footer className="admin-login-footer">
          <LockKeyhole size={13} />
          Authorized church personnel only
        </footer>

      </motion.section>

      <Link to="/" className="admin-back-link">
        <ArrowLeft size={16} />
        Return to P.D.T. Website
      </Link>

    </main>
  )
}
