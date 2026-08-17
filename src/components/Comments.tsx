import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useTerms } from '@/context/TermsContext'
import type { CommentWithAuthor } from '@/lib/database.types'
import { classNames, timeAgo } from '@/lib/format'
import { Avatar } from './ui/Avatar'
import { ReportButton } from './ReportButton'
import { Spinner } from './ui/Feedback'
import { CommentIcon } from './ui/Icons'

const MAX_COMMENT_LENGTH = 2000

interface CommentFormProps {
  postId: string
  parentId?: string | null
  placeholder: string
  autoFocus?: boolean
  compact?: boolean
  onPosted: (comment: CommentWithAuthor) => void
  onCancel?: () => void
}

function CommentForm({
  postId,
  parentId = null,
  placeholder,
  autoFocus = false,
  compact = false,
  onPosted,
  onCancel,
}: CommentFormProps) {
  const { user, profile } = useAuth()
  const { accepted, requireAcceptance } = useTerms()
  const navigate = useNavigate()
  const [body, setBody] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) {
    return (
      <div className="rounded-2xl border border-ink-100 bg-ink-50 px-4 py-3 text-sm text-ink-600">
        <Link to="/login" className="font-bold text-bay-700 hover:underline">
          Log in
        </Link>{' '}
        or{' '}
        <Link to="/signup" className="font-bold text-bay-700 hover:underline">
          join Bargain Bay
        </Link>{' '}
        to join the discussion.
      </div>
    )
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!user) {
      navigate('/login')
      return
    }

    // Terms gate — mirrored by the RLS policy on comments.
    if (!requireAcceptance()) return

    const trimmed = body.trim()
    if (!trimmed) return

    setSaving(true)
    setError(null)

    const { data, error: insertError } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        user_id: user.id,
        parent_comment_id: parentId,
        body: trimmed,
      })
      .select('*')
      .single()

    setSaving(false)

    if (insertError || !data) {
      console.error('Failed to comment', insertError)
      setError('We could not post that comment. Please try again.')
      return
    }

    setBody('')
    onPosted({
      ...data,
      author_username: profile?.username ?? 'you',
      author_avatar_url: profile?.avatar_url ?? null,
    })
    onCancel?.()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        {!compact && profile && (
          <Avatar username={profile.username} avatarUrl={profile.avatar_url} />
        )}
        <textarea
          className={classNames('input resize-y', compact ? 'min-h-[64px]' : 'min-h-[84px]')}
          value={body}
          maxLength={MAX_COMMENT_LENGTH}
          autoFocus={autoFocus}
          onChange={(event) => setBody(event.target.value)}
          placeholder={accepted ? placeholder : 'Accept the community guidelines to comment…'}
        />
      </div>

      {error && <p className="form-error">{error}</p>}

      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="btn-primary px-4 py-1.5 text-sm"
          disabled={saving || !body.trim()}
        >
          {saving && <Spinner className="h-4 w-4" />}
          {parentId ? 'Reply' : 'Comment'}
        </button>
      </div>
    </form>
  )
}

interface CommentItemProps {
  comment: CommentWithAuthor
  replies: CommentWithAuthor[]
  postId: string
  onPosted: (comment: CommentWithAuthor) => void
  onDeleted: (id: string) => void
}

function CommentItem({ comment, replies, postId, onPosted, onDeleted }: CommentItemProps) {
  const { user, isAdmin } = useAuth()
  const [replying, setReplying] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const canDelete = user?.id === comment.user_id || isAdmin

  async function handleDelete() {
    if (!window.confirm('Delete this comment? Any replies to it go too.')) return

    setDeleting(true)
    const { error } = await supabase.from('comments').delete().eq('id', comment.id)
    setDeleting(false)

    if (error) {
      console.error('Failed to delete comment', error)
      return
    }

    onDeleted(comment.id)
  }

  return (
    <li className="flex flex-col gap-2">
      <div className="flex gap-2.5">
        <Link to={`/profile/${comment.author_username}`} className="shrink-0">
          <Avatar username={comment.author_username} avatarUrl={comment.author_avatar_url} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="rounded-2xl rounded-tl-sm bg-ink-100/70 px-3.5 py-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <Link
                to={`/profile/${comment.author_username}`}
                className="text-sm font-bold text-ink-900 hover:text-bay-700"
              >
                {comment.author_username}
              </Link>
              <time dateTime={comment.created_at} className="text-xs text-ink-400">
                {timeAgo(comment.created_at)}
              </time>
            </div>
            <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-800">
              {comment.body}
            </p>
          </div>

          <div className="mt-1 flex items-center gap-3 pl-1">
            <button
              type="button"
              onClick={() => setReplying((open) => !open)}
              className="text-xs font-semibold text-ink-500 transition hover:text-bay-700"
            >
              Reply
            </button>
            <ReportButton targetType="comment" targetId={comment.id} />
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="text-xs font-semibold text-ink-400 transition hover:text-flame-600"
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            )}
          </div>

          {replying && (
            <div className="mt-2">
              <CommentForm
                postId={postId}
                parentId={comment.id}
                placeholder={`Reply to ${comment.author_username}…`}
                compact
                autoFocus
                onPosted={onPosted}
                onCancel={() => setReplying(false)}
              />
            </div>
          )}
        </div>
      </div>

      {replies.length > 0 && (
        <ul className="ml-5 flex flex-col gap-3 border-l-2 border-ink-100 pl-3 sm:ml-6 sm:pl-4">
          {replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              replies={[]}
              postId={postId}
              onPosted={onPosted}
              onDeleted={onDeleted}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export function CommentSection({
  postId,
  onCountChange,
}: {
  postId: string
  onCountChange?: (count: number) => void
}) {
  const [comments, setComments] = useState<CommentWithAuthor[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)

    supabase
      .from('comments_with_author')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Failed to load comments', error)
        setComments(data ?? [])
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [postId])

  useEffect(() => {
    onCountChange?.(comments.length)
  }, [comments.length, onCountChange])

  const handlePosted = useCallback((comment: CommentWithAuthor) => {
    setComments((current) => [...current, comment])
  }, [])

  const handleDeleted = useCallback((id: string) => {
    setComments((current) =>
      current.filter((comment) => comment.id !== id && comment.parent_comment_id !== id),
    )
  }, [])

  // One level of nesting: top-level comments newest first, replies oldest first.
  const { roots, repliesByParent } = useMemo(() => {
    const rootComments = comments
      .filter((comment) => comment.parent_comment_id === null)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))

    const grouped = new Map<string, CommentWithAuthor[]>()
    for (const comment of comments) {
      if (!comment.parent_comment_id) continue
      const list = grouped.get(comment.parent_comment_id) ?? []
      list.push(comment)
      grouped.set(comment.parent_comment_id, list)
    }

    return { roots: rootComments, repliesByParent: grouped }
  }, [comments])

  return (
    <section className="card flex flex-col gap-4 p-4 sm:p-5" aria-label="Discussion">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-ink-950">
        <CommentIcon className="h-5 w-5 text-ink-400" />
        {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
      </h2>

      <CommentForm
        postId={postId}
        placeholder="Is this actually a good price? Let people know."
        onPosted={handlePosted}
      />

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="flex gap-2.5">
              <div className="skeleton h-9 w-9 rounded-full" />
              <div className="flex-1">
                <div className="skeleton h-16 w-full rounded-2xl" />
              </div>
            </div>
          ))}
        </div>
      ) : roots.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-400">
          No comments yet — be the first to say whether this is a genuine bargain.
        </p>
      ) : (
        <ul className="flex flex-col gap-4 border-t border-ink-100 pt-4">
          {roots.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              replies={(repliesByParent.get(comment.id) ?? []).sort((a, b) =>
                a.created_at.localeCompare(b.created_at),
              )}
              postId={postId}
              onPosted={handlePosted}
              onDeleted={handleDeleted}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
