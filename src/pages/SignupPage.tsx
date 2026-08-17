import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useTerms } from '@/context/TermsContext'
import { Spinner } from '@/components/ui/Feedback'
import { GoogleIcon } from '@/components/ui/Icons'
import { classNames } from '@/lib/format'

export function SignupPage() {
  const { signUp, signInWithGoogle, user, loading } = useAuth()
  const { open: openTerms } = useTerms()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmationSent, setConfirmationSent] = useState(false)

  if (!loading && user && !confirmationSent) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    // Acceptance is required to create the account — the tick is what writes
    // profiles.terms_accepted_at via the signup trigger.
    if (!agreed) {
      setError('You need to accept the community guidelines before joining.')
      return
    }

    const trimmedUsername = username.trim()
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(trimmedUsername)) {
      setError('Usernames are 3–24 characters: letters, numbers and underscores only.')
      return
    }
    if (password.length < 8) {
      setError('Passwords need to be at least 8 characters.')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      const { needsEmailConfirmation } = await signUp({
        email: email.trim(),
        password,
        username: trimmedUsername,
        acceptedTerms: agreed,
      })

      if (needsEmailConfirmation) {
        setConfirmationSent(true)
        setSubmitting(false)
        return
      }

      navigate('/', { replace: true })
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : ''
      setError(
        message.toLowerCase().includes('already')
          ? 'There is already an account with that email.'
          : message || 'We could not create your account. Please try again.',
      )
      setSubmitting(false)
    }
  }

  if (confirmationSent) {
    return (
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4 py-10 text-center">
        <span className="text-4xl">📬</span>
        <h1 className="text-2xl font-extrabold text-ink-950">Check your inbox</h1>
        <p className="text-sm leading-relaxed text-ink-600">
          We have sent a confirmation link to <strong>{email}</strong>. Click it to activate
          your account, then come back and start sharing bargains.
        </p>
        <Link to="/" className="btn-secondary">
          Back to the feed
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-5 py-6">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">
          Join Bargain Bay
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Free, takes a minute, and you can start posting straight away.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4 p-5">
        <div>
          <label className="label" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="dealhunter92"
            maxLength={24}
            required
          />
          <p className="form-hint">This is what other members see. 3–24 characters.</p>
        </div>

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
            autoComplete="new-password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
          <p className="form-hint">At least 8 characters.</p>
        </div>

        <label
          className={classNames(
            'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition',
            agreed ? 'border-bay-500 bg-bay-50' : 'border-ink-200',
          )}
        >
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-bay-600"
            required
          />
          <span className="text-sm leading-relaxed text-ink-700">
            <strong className="font-bold text-ink-900">I agree</strong> to keep Bargain Bay
            family friendly: no offensive content, no scams or fake discounts, no counterfeit
            or illegal goods, no spam, and respect for everyone in the comments. I have read
            the{' '}
            <Link
              to="/terms"
              className="font-semibold text-bay-700 underline"
              onClick={(event) => event.stopPropagation()}
            >
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link
              to="/guidelines"
              className="font-semibold text-bay-700 underline"
              onClick={(event) => event.stopPropagation()}
            >
              Community Guidelines
            </Link>
            .
          </span>
        </label>

        <button
          type="button"
          className="self-start text-xs font-semibold text-bay-700 hover:underline"
          onClick={openTerms}
        >
          Show me the rules in full
        </button>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn-primary py-3" disabled={submitting || !agreed}>
          {submitting && <Spinner className="h-4 w-4" />}
          Create my account
        </button>

        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-ink-400">
          <span className="h-px flex-1 bg-ink-100" />
          or
          <span className="h-px flex-1 bg-ink-100" />
        </div>

        <button
          type="button"
          className="btn-secondary py-3"
          onClick={async () => {
            try {
              await signInWithGoogle()
            } catch {
              setError('We could not start Google sign in. Please try again.')
            }
          }}
        >
          <GoogleIcon className="h-5 w-5" />
          Continue with Google
        </button>
        <p className="text-center text-xs text-ink-400">
          Signing up with Google? You will be asked to accept the guidelines before your first
          post.
        </p>
      </form>

      <p className="text-center text-sm text-ink-500">
        Already a member?{' '}
        <Link to="/login" className="font-bold text-bay-700 hover:underline">
          Log in
        </Link>
      </p>
    </div>
  )
}
