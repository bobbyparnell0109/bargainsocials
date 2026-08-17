import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { classNames } from '@/lib/format'
import { ArrowDownIcon, ArrowUpIcon } from './ui/Icons'

interface VoteButtonsProps {
  postId: string
  score: number
  /** 1, -1, or 0 when the signed-in user has not voted. */
  userVote: number
  orientation?: 'horizontal' | 'vertical'
  onChange?: (nextVote: number, nextScore: number) => void
}

export function VoteButtons({
  postId,
  score,
  userVote,
  orientation = 'horizontal',
  onChange,
}: VoteButtonsProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [vote, setVote] = useState(userVote)
  const [total, setTotal] = useState(score)
  const [busy, setBusy] = useState(false)

  // Re-seed when the parent refetches (sort change, navigation, realtime).
  useEffect(() => setVote(userVote), [userVote])
  useEffect(() => setTotal(score), [score])

  async function cast(value: 1 | -1) {
    if (!user) {
      navigate('/login', { state: { from: window.location.pathname } })
      return
    }
    if (busy) return

    const previousVote = vote
    const previousTotal = total
    const isUndo = previousVote === value
    const nextVote = isUndo ? 0 : value
    const nextTotal = previousTotal - previousVote + nextVote

    // Optimistic — the tally is cheap to roll back if the write fails.
    setVote(nextVote)
    setTotal(nextTotal)
    setBusy(true)

    const { error } = isUndo
      ? await supabase.from('votes').delete().eq('post_id', postId).eq('user_id', user.id)
      : await supabase
          .from('votes')
          .upsert({ post_id: postId, user_id: user.id, value }, { onConflict: 'post_id,user_id' })

    setBusy(false)

    if (error) {
      console.error('Vote failed', error)
      setVote(previousVote)
      setTotal(previousTotal)
      return
    }

    onChange?.(nextVote, nextTotal)
  }

  const vertical = orientation === 'vertical'

  return (
    <div
      className={classNames(
        'inline-flex items-center gap-0.5 rounded-full bg-ink-50 p-0.5 ring-1 ring-ink-100',
        vertical && 'flex-col',
      )}
    >
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void cast(1)
        }}
        aria-label="Upvote"
        aria-pressed={vote === 1}
        className={classNames(
          'rounded-full p-1.5 transition',
          vote === 1
            ? 'bg-bay-600 text-white'
            : 'text-ink-500 hover:bg-white hover:text-bay-600',
        )}
      >
        <ArrowUpIcon className="h-4 w-4" />
      </button>

      <span
        className={classNames(
          'min-w-[1.75rem] text-center text-sm font-bold tabular-nums',
          vote === 1 && 'text-bay-700',
          vote === -1 && 'text-flame-600',
          vote === 0 && 'text-ink-700',
        )}
      >
        {total}
      </span>

      <button
        type="button"
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          void cast(-1)
        }}
        aria-label="Downvote"
        aria-pressed={vote === -1}
        className={classNames(
          'rounded-full p-1.5 transition',
          vote === -1
            ? 'bg-flame-500 text-white'
            : 'text-ink-500 hover:bg-white hover:text-flame-600',
        )}
      >
        <ArrowDownIcon className="h-4 w-4" />
      </button>
    </div>
  )
}
