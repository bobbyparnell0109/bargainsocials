import { useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useFeed } from '@/hooks/useFeed'
import { useCategories } from '@/hooks/useCategories'
import { FeedControls } from '@/components/FeedControls'
import { PostList } from '@/components/PostList'
import { EmptyState } from '@/components/ui/Feedback'
import { SORT_OPTIONS, type SortKey } from '@/lib/constants'
import { PlusIcon } from '@/components/ui/Icons'

const VALID_SORTS = new Set(SORT_OPTIONS.map((option) => option.value))

export function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { categories, loading: loadingCategories } = useCategories()

  const sortParam = searchParams.get('sort')
  const sort: SortKey = VALID_SORTS.has(sortParam as SortKey) ? (sortParam as SortKey) : 'hot'
  const search = searchParams.get('q') ?? ''

  const category = categories.find((item) => item.slug === slug)

  const feed = useFeed(
    useMemo(
      () => ({ sort, search, categorySlug: slug ?? null }),
      [sort, search, slug],
    ),
  )

  function updateParams(patch: Record<string, string | null>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(patch)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  if (!loadingCategories && !category) {
    return (
      <EmptyState
        title="Category not found"
        description="That category does not exist — it may have been renamed."
        action={
          <Link to="/" className="btn-primary">
            Back to the feed
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Link to="/" className="text-sm font-semibold text-bay-700 hover:underline">
          ← All bargains
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-950">
          {category?.name ?? 'Category'}
        </h1>
        <p className="mt-0.5 text-sm text-ink-500">
          Every {category?.name.toLowerCase() ?? ''} bargain the community has shared.
        </p>
      </div>

      <FeedControls
        sort={sort}
        onSortChange={(value) => updateParams({ sort: value === 'hot' ? null : value })}
        search={search}
        onSearchChange={(value) => updateParams({ q: value || null })}
        categorySlug={slug ?? null}
        onCategoryChange={() => undefined}
        showCategories={false}
      />

      <PostList
        posts={feed.posts}
        votes={feed.votes}
        loading={feed.loading || loadingCategories}
        loadingMore={feed.loadingMore}
        hasMore={feed.hasMore}
        error={feed.error}
        onLoadMore={feed.loadMore}
        onVoteChange={feed.applyVote}
        onRetry={feed.refresh}
        empty={
          <EmptyState
            icon={<span className="text-2xl">🛍️</span>}
            title={`Nothing in ${category?.name ?? 'this category'} yet`}
            description="No one has posted here so far. If you have spotted something good, this is your moment."
            action={
              <Link to="/submit" className="btn-primary">
                <PlusIcon className="h-4 w-4" />
                Post a bargain
              </Link>
            }
          />
        }
      />
    </div>
  )
}
