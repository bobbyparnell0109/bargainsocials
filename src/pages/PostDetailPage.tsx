import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import type { PostWithStats } from '@/lib/database.types'
import { formatDate, hostnameOf, safeExternalUrl, timeAgo } from '@/lib/format'
import { CategoryChip, DiscountBadge, ExpiryChip, PriceRow, SourceChip } from '@/components/Badges'
import { VoteButtons } from '@/components/VoteButtons'
import { CommentSection } from '@/components/Comments'
import { ReportButton } from '@/components/ReportButton'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState, PageLoader } from '@/components/ui/Feedback'
import { LinkIcon } from '@/components/ui/Icons'

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, isAdmin } = useAuth()

  const [post, setPost] = useState<PostWithStats | null>(null)
  const [userVote, setUserVote] = useState(0)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!id) return
    let active = true
    setLoading(true)
    setNotFound(false)

    supabase
      .from('posts_with_stats')
      .select('*')
      .eq('id', id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Failed to load post', error)
        if (!data) setNotFound(true)
        setPost(data ?? null)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (!id || !user) {
      setUserVote(0)
      return
    }

    let active = true
    supabase
      .from('votes')
      .select('value')
      .eq('post_id', id)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setUserVote(data?.value ?? 0)
      })

    return () => {
      active = false
    }
  }, [id, user])

  const handleCommentCount = useCallback((count: number) => {
    setPost((current) => (current ? { ...current, comment_count: count } : current))
  }, [])

  async function handleDelete() {
    if (!post) return
    if (!window.confirm('Delete this bargain? This cannot be undone.')) return

    setDeleting(true)
    const { error } = await supabase.from('posts').delete().eq('id', post.id)
    setDeleting(false)

    if (error) {
      console.error('Failed to delete post', error)
      return
    }

    navigate('/')
  }

  if (loading) return <PageLoader label="Loading bargain" />

  if (notFound || !post) {
    return (
      <EmptyState
        icon={<span className="text-2xl">🕵️</span>}
        title="Bargain not found"
        description="This deal may have been removed by its owner or by a moderator."
        action={
          <Link to="/" className="btn-primary">
            Back to the feed
          </Link>
        }
      />
    )
  }

  const link = safeExternalUrl(post.source_url)
  const canManage = user?.id === post.user_id || isAdmin

  return (
    <div className="flex flex-col gap-4">
      <Link to="/" className="text-sm font-semibold text-bay-700 hover:underline">
        ← All bargains
      </Link>

      <article className="card overflow-hidden">
        {post.image_url && (
          <div className="relative bg-ink-100">
            <img
              src={post.image_url}
              alt={post.title}
              className="max-h-[420px] w-full object-contain"
            />
            {post.discount_percent !== null && post.discount_percent > 0 && (
              <div className="absolute left-3 top-3">
                <DiscountBadge percent={post.discount_percent} size="lg" />
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          {post.status === 'removed' && (
            <p className="rounded-xl bg-flame-50 px-4 py-2.5 text-sm font-semibold text-flame-800">
              This post has been removed by a moderator. Only you and admins can see it.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryChip name={post.category_name} slug={post.category_slug} />
            <SourceChip value={post.source_type} />
            {post.expires_at && (
              <ExpiryChip expiresAt={post.expires_at} expired={post.is_expired} />
            )}
          </div>

          <h1 className="text-xl font-extrabold leading-tight text-ink-950 sm:text-2xl">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <PriceRow price={post.price} originalPrice={post.original_price} size="lg" />
            {!post.image_url &&
              post.discount_percent !== null &&
              post.discount_percent > 0 && <DiscountBadge percent={post.discount_percent} />}
          </div>

          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="btn-primary w-full py-3 text-base sm:w-auto sm:self-start"
            >
              <LinkIcon className="h-4 w-4" />
              Go to the deal on {hostnameOf(link)}
            </a>
          )}

          <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-700">
            {post.description}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-4">
            <Link
              to={`/profile/${post.author_username}`}
              className="flex items-center gap-2.5 transition hover:opacity-80"
            >
              <Avatar username={post.author_username} avatarUrl={post.author_avatar_url} />
              <span className="text-sm">
                <span className="block font-bold text-ink-900">{post.author_username}</span>
                <span className="block text-xs text-ink-500">
                  Posted {timeAgo(post.created_at)} · {post.author_reputation} rep
                </span>
              </span>
            </Link>

            <VoteButtons postId={post.id} score={post.score} userVote={userVote} />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-ink-400">
            <span>Posted {formatDate(post.created_at)}</span>
            <ReportButton targetType="post" targetId={post.id} />
            {canManage && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="font-semibold text-ink-400 transition hover:text-flame-600"
              >
                {deleting ? 'Deleting…' : 'Delete post'}
              </button>
            )}
          </div>
        </div>
      </article>

      <CommentSection postId={post.id} onCountChange={handleCommentCount} />
    </div>
  )
}
