import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useFeed } from '@/hooks/useFeed'
import { FeedControls } from '@/components/FeedControls'
import { PostList } from '@/components/PostList'
import { EmptyState } from '@/components/ui/Feedback'
import { SORT_OPTIONS, type SortKey } from '@/lib/constants'
import { useAuth } from '@/context/AuthContext'
import { PlusIcon } from '@/components/ui/Icons'

const VALID_SORTS = new Set(SORT_OPTIONS.map((option) => option.value))

export function FeedPage() {
  // Feed state lives in the URL, so a sorted/filtered feed can be shared and
  // survives the back button.
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()

  const sortParam = searchParams.get('sort')
  const sort: SortKey = VALID_SORTS.has(sortParam as SortKey) ? (sortParam as SortKey) : 'hot'
  const search = searchParams.get('q') ?? ''
  const categorySlug = searchParams.get('category')
  const autoFocusSearch = searchParams.get('focus') === 'search'

  const feed = useFeed(
    useMemo(() => ({ sort, search, categorySlug }), [sort, search, categorySlug]),
  )

  function updateParams(patch: Record<string, string | null>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        next.delete('focus')
        for (const [key, value] of Object.entries(patch)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  const isFiltered = Boolean(search || categorySlug)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">
          Today&apos;s bargains
        </h1>
        <p className="mt-0.5 text-sm text-ink-500">
          Genuine finds from the community — online, in store and at the car boot.
        </p>
      </div>

      <FeedControls
        sort={sort}
        onSortChange={(value) => updateParams({ sort: value === 'hot' ? null : value })}
        search={search}
        onSearchChange={(value) => updateParams({ q: value || null })}
        categorySlug={categorySlug}
        onCategoryChange={(value) => updateParams({ category: value })}
        autoFocusSearch={autoFocusSearch}
      />

      <PostList
        posts={feed.posts}
        votes={feed.votes}
        loading={feed.loading}
        loadingMore={feed.loadingMore}
        hasMore={feed.hasMore}
        error={feed.error}
        onLoadMore={feed.loadMore}
        onVoteChange={feed.applyVote}
        onRetry={feed.refresh}
        empty={
          isFiltered ? (
            <EmptyState
              title="No bargains match that"
              description="Try a different search term, or clear the filters to see everything the community has posted."
              action={
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => updateParams({ q: null, category: null })}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <EmptyState
              icon={<span className="text-2xl">🏷️</span>}
              title="No bargains yet"
              description="The bay is empty. Be the first to share a deal you have spotted — a supermarket yellow sticker, a car boot find, anything genuinely good."
              action={
                <Link to={user ? '/submit' : '/signup'} className="btn-primary">
                  <PlusIcon className="h-4 w-4" />
                  {user ? 'Post the first bargain' : 'Join and post a bargain'}
                </Link>
              }
            />
          )
        }
      />
    </div>
  )
}
