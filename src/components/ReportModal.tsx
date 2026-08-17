import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from './ui/Modal'
import { Spinner } from './ui/Feedback'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { REPORT_REASONS } from '@/lib/constants'
import type { ReportReason, ReportTarget } from '@/lib/database.types'
import { classNames } from '@/lib/format'
import { FlagIcon } from './ui/Icons'

interface ReportModalProps {
  open: boolean
  onClose: () => void
  targetType: ReportTarget
  targetId: string
}

export function ReportModal({ open, onClose, targetType, targetId }: ReportModalProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [reason, setReason] = useState<ReportReason>('spam')
  const [details, setDetails] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  function reset() {
    setReason('spam')
    setDetails('')
    setError(null)
    setDone(false)
    onClose()
  }

  async function submit() {
    if (!user) {
      navigate('/login')
      return
    }

    setSaving(true)
    setError(null)

    const { error: insertError } = await supabase.from('reports').insert({
      target_type: targetType,
      target_id: targetId,
      reporter_id: user.id,
      reason,
      details: details.trim() || null,
    })

    setSaving(false)

    if (insertError) {
      // The unique constraint keeps one report per person per item.
      setError(
        insertError.code === '23505'
          ? 'You have already reported this — our moderators are on it.'
          : 'We could not send that report. Please try again.',
      )
      return
    }

    setDone(true)
  }

  return (
    <Modal
      open={open}
      onClose={reset}
      title={done ? 'Report received' : `Report this ${targetType}`}
      footer={
        done ? (
          <button type="button" className="btn-primary w-full" onClick={reset}>
            Done
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            {error && <p className="form-error">{error}</p>}
            <div className="flex gap-2">
              <button type="button" className="btn-secondary flex-1" onClick={reset}>
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger flex-1"
                onClick={submit}
                disabled={saving}
              >
                {saving ? <Spinner className="h-4 w-4" /> : <FlagIcon className="h-4 w-4" />}
                Send report
              </button>
            </div>
          </div>
        )
      }
    >
      {done ? (
        <p className="py-4 text-center text-sm leading-relaxed text-ink-600">
          Thanks for helping keep Bargain Bay family friendly. A moderator will review this
          {targetType === 'post' ? ' post' : ' comment'} shortly.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <fieldset>
            <legend className="label">What is wrong with it?</legend>
            <div className="flex flex-col gap-2">
              {REPORT_REASONS.map((option) => (
                <label
                  key={option.value}
                  className={classNames(
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition',
                    reason === option.value
                      ? 'border-bay-500 bg-bay-50'
                      : 'border-ink-200 hover:bg-ink-50',
                  )}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={option.value}
                    checked={reason === option.value}
                    onChange={() => setReason(option.value)}
                    className="mt-1 h-4 w-4 accent-bay-600"
                  />
                  <span>
                    <span className="block text-sm font-bold text-ink-900">{option.label}</span>
                    <span className="block text-xs text-ink-500">{option.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="label" htmlFor="report-details">
              Anything else? <span className="font-normal text-ink-400">(optional)</span>
            </label>
            <textarea
              id="report-details"
              className="input min-h-[80px] resize-y"
              maxLength={500}
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Give our moderators a bit of context."
            />
          </div>
        </div>
      )}
    </Modal>
  )
}
