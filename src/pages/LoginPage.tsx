import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Spinner } from '@/components/ui/Feedback'
import { GoogleIcon } from '@/components/ui/Icons'

export function LoginPage() {
  const { signIn, signInWithGoogle, user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/'

  if (!loading && user) return <Navigate to={redirectTo} replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      await signIn(email.trim(), password)
      navigate(redirectTo, { replace: true })
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message.toLowerCase().includes('invalid')
          ? 'That email and password combination did not work.'
          : 'We could not sign you in. Please try again.',
      )
      setSubmitting(false)
    }
  }

  async function handleGoogle() {
    setError(null)
    try {
      await signInWithGoogle()
    } catch {
      setError('We could not start Google sign in. Please try again.')
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 py-6">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-500">
          Log in to vote, comment and post your own finds.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-5">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-primary py-3" disabled={submitting}>
          {submitting && <Spinner className="h-4 w-4" />}
          Log in
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-ink-400">
          <span className="h-px flex-1 bg-ink-100" />
          or
          <span className="h-px flex-1 bg-ink-100" />
        </div>

        <button type="button" className="btn-secondary py-3" onClick={handleGoogle}>
          <GoogleIcon className="h-5 w-5" />
          Continue with Google
        </button>
      </form>

      <p className="text-center text-sm text-ink-500">
        New here?{' '}
        <Link to="/signup" className="font-bold text-bay-700 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
