import type { ReactNode } from 'react'
import type { PostWithStats } from '@/lib/database.types'
import { PostCard } from './PostCard'
import { CardSkeleton, ErrorNotice, Spinner } from './ui/Feedback'

interface PostListProps {
  posts: PostWithStats[]
  votes: Record<string, number>
  loading: boolean
  loadingMore: boolean
  hasMore: boolean
  error: string | null
  onLoadMore: () => void
  onVoteChange: (postId: string, nextVote: number, nextScore: number) => void
  onRetry?: () => void
  empty: ReactNode
}

export function PostList({
  posts,
  votes,
  loading,
  loadingMore,
  hasMore,
  error,
  onLoadMore,
  onVoteChange,
  onRetry,
  empty,
}: PostListProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <CardSkeleton key={index} />
        ))}
      </div>
    )
  }

  if (error) return <ErrorNotice message={error} onRetry={onRetry} />

  if (posts.length === 0) return <>{empty}</>

  return (
    <div className="flex flex-col gap-3">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          userVote={votes[post.id] ?? 0}
          onVoteChange={onVoteChange}
        />
      ))}

      {hasMore && (
        <button
          type="button"
          className="btn-secondary mx-auto mt-2"
          onClick={onLoadMore}
          disabled={loadingMore}
        >
          {loadingMore && <Spinner className="h-4 w-4" />}
          {loadingMore ? 'Loading' : 'Load more bargains'}
        </button>
      )}
    </div>
  )
}
