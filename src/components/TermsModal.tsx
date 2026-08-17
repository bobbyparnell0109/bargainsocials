import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from './ui/Modal'
import { CheckIcon, ShieldIcon } from './ui/Icons'
import { COMMUNITY_RULES } from '@/lib/constants'
import { useTerms } from '@/context/TermsContext'
import { useAuth } from '@/context/AuthContext'
import { Spinner } from './ui/Feedback'

/**
 * Shown on the first visit (anonymous visitors are remembered via localStorage,
 * members via profiles.terms_accepted_at) and re-opened whenever someone tries
 * to post or comment without having accepted.
 */
export function TermsModal() {
  const { isOpen, accept, accepted, close } = useTerms()
  const { user } = useAuth()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleAccept() {
    setSaving(true)
    setError(null)
    try {
      await accept()
    } catch (caught) {
      console.error(caught)
      setError('We could not save your acceptance. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={isOpen}
      title="Welcome to Bargain Bay"
      size="lg"
      // Someone who has already accepted can browse the rules and close them
      // again; a first-time visitor must accept to continue.
      onClose={accepted ? close : undefined}
      footer={
        <div className="flex flex-col gap-3">
          {error && <p className="form-error">{error}</p>}

          <button
            type="button"
            className="btn-primary w-full py-3 text-base"
            onClick={handleAccept}
            disabled={saving}
          >
            {saving ? <Spinner className="h-5 w-5" /> : <CheckIcon className="h-5 w-5" />}
            Accept and Continue
          </button>

          <p className="text-center text-xs text-ink-500">
            By continuing you agree to our{' '}
            <Link to="/terms" className="font-semibold text-bay-700 underline" onClick={close}>
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/guidelines" className="font-semibold text-bay-700 underline" onClick={close}>
              Community Guidelines
            </Link>
            .
          </p>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-2xl bg-bay-50 p-4">
          <ShieldIcon className="mt-0.5 h-6 w-6 shrink-0 text-bay-600" />
          <div>
            <p className="text-sm font-bold text-bay-900">
              This is a family friendly community.
            </p>
            <p className="mt-1 text-sm leading-relaxed text-bay-800">
              Bargain Bay is for sharing genuine UK bargains — online deals, car boot finds,
              Marketplace listings and in-store discounts. Everyone here should be able to
              browse safely, so we keep the rules simple and we enforce them.
            </p>
          </div>
        </div>

        <ul className="flex flex-col gap-3">
          {COMMUNITY_RULES.map((rule) => (
            <li key={rule.title} className="flex items-start gap-3">
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-bay-100 text-bay-700"
                aria-hidden="true"
              >
                <CheckIcon className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-sm font-bold text-ink-900">{rule.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-ink-600">{rule.body}</p>
              </div>
            </li>
          ))}
        </ul>

        <p className="rounded-xl bg-ink-50 px-4 py-3 text-xs leading-relaxed text-ink-600">
          Breaking these rules can get your post removed and your account suspended.
          {user
            ? ' Accepting is recorded against your account, and you will need it before you can post or comment.'
            : ' You will be asked to agree again when you create an account.'}
        </p>
      </div>
    </Modal>
  )
}
