import { Link } from 'react-router-dom'
import type { PostWithStats } from '@/lib/database.types'
import { classNames, timeAgo } from '@/lib/format'
import { CategoryChip, DiscountBadge, ExpiryChip, PriceRow, SourceChip } from './Badges'
import { VoteButtons } from './VoteButtons'
import { CommentIcon, ImageIcon } from './ui/Icons'

interface PostCardProps {
  post: PostWithStats
  userVote: number
  onVoteChange?: (postId: string, nextVote: number, nextScore: number) => void
}

export function PostCard({ post, userVote, onVoteChange }: PostCardProps) {
  const dimmed = post.is_expired || post.status !== 'active'

  return (
    <article
      className={classNames(
        'card group relative overflow-hidden transition hover:border-ink-200 hover:shadow-pop/50',
        dimmed && 'opacity-75',
      )}
    >
      <div className="flex gap-3 p-3">
        {/* Thumbnail */}
        <Link
          to={`/post/${post.id}`}
          // `self-start` stops the flex row stretching the thumbnail to the
          // full height of the card body.
          className="relative shrink-0 self-start overflow-hidden rounded-xl"
          tabIndex={-1}
          aria-hidden="true"
        >
          <div className="h-24 w-24 bg-ink-100 sm:h-28 sm:w-28">
            {post.image_url ? (
              <img
                src={post.image_url}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-300">
                <ImageIcon className="h-7 w-7" />
              </div>
            )}
          </div>

          {post.discount_percent !== null && post.discount_percent > 0 && (
            <div className="absolute left-1 top-1">
              <DiscountBadge percent={post.discount_percent} size="sm" />
            </div>
          )}
        </Link>

        {/* Body */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="text-[15px] font-bold leading-snug text-ink-950">
            <Link
              to={`/post/${post.id}`}
              className="line-clamp-2-fallback after:absolute after:inset-0 after:content-['']"
            >
              {post.title}
            </Link>
          </h2>

          <PriceRow price={post.price} originalPrice={post.original_price} />

          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryChip name={post.category_name} slug={post.category_slug} />
            <SourceChip value={post.source_type} />
            {post.expires_at && (
              <ExpiryChip expiresAt={post.expires_at} expired={post.is_expired} />
            )}
          </div>

          {/* Byline and actions stack at phone widths — sharing one row there
              squeezes the username down to a single initial. */}
          <div className="mt-auto flex flex-col gap-1 pt-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-ink-500">
              <Link
                to={`/profile/${post.author_username}`}
                className="relative z-10 truncate font-semibold text-ink-600 hover:text-bay-700"
              >
                {post.author_username}
              </Link>
              <span aria-hidden="true">·</span>
              <time dateTime={post.created_at} className="shrink-0">
                {timeAgo(post.created_at)}
              </time>
            </div>

            <div className="relative z-10 flex shrink-0 items-center justify-end gap-2">
              <Link
                to={`/post/${post.id}`}
                className="inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-xs
                           font-semibold text-ink-500 transition hover:bg-ink-100 hover:text-ink-800"
                aria-label={`${post.comment_count} comments`}
              >
                <CommentIcon className="h-4 w-4" />
                {post.comment_count}
              </Link>

              <VoteButtons
                postId={post.id}
                score={post.score}
                userVote={userVote}
                onChange={(nextVote, nextScore) => onVoteChange?.(post.id, nextVote, nextScore)}
              />
            </div>
          </div>
        </div>
      </div>

      {post.status === 'removed' && (
        <p className="border-t border-ink-100 bg-ink-50 px-3 py-1.5 text-xs font-semibold text-ink-500">
          Removed by a moderator — only you and admins can see this.
        </p>
      )}
    </article>
  )
}
