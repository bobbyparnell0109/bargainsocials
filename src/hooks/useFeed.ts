import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchFeed, fetchUserVotes, PAGE_SIZE, type FeedQuery } from '@/lib/queries'
import type { PostWithStats } from '@/lib/database.types'
import { useAuth } from '@/context/AuthContext'

type Params = Omit<FeedQuery, 'page'>

/**
 * Loads a page of the feed, tracks the signed-in user's votes for those posts,
 * and exposes a "load more" that appends the next page.
 */
export function useFeed(params: Params) {
  const { user } = useAuth()
  const [posts, setPosts] = useState<PostWithStats[]>([])
  const [votes, setVotes] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pageRef = useRef(0)

  const { sort, categorySlug, search, authorId, includeExpired } = params

  // A counter the caller can bump to force a refetch (e.g. after deleting a post).
  const [nonce, setNonce] = useState(0)
  const refresh = useCallback(() => setNonce((value) => value + 1), [])

  const loadVotes = useCallback(
    async (rows: PostWithStats[]) => {
      if (!user || rows.length === 0) return
      try {
        const map = await fetchUserVotes(
          user.id,
          rows.map((row) => row.id),
        )
        setVotes((current) => ({ ...current, ...map }))
      } catch (caught) {
        console.error('Failed to load votes', caught)
      }
    },
    [user],
  )

  useEffect(() => {
    let active = true
    pageRef.current = 0
    setLoading(true)
    setError(null)

    // `authorId === null` means "waiting for the profile to resolve".
    if (authorId === null) {
      setPosts([])
      setLoading(false)
      return
    }

    fetchFeed({ sort, categorySlug, search, authorId, includeExpired, page: 0 })
      .then(async (rows) => {
        if (!active) return
        setPosts(rows)
        setHasMore(rows.length === PAGE_SIZE)
        setVotes({})
        await loadVotes(rows)
      })
      .catch((caught: unknown) => {
        if (!active) return
        console.error('Failed to load feed', caught)
        setError(caught instanceof Error ? caught.message : 'Could not load bargains.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [sort, categorySlug, search, authorId, includeExpired, nonce, loadVotes])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return

    setLoadingMore(true)
    try {
      const nextPage = pageRef.current + 1
      const rows = await fetchFeed({
        sort,
        categorySlug,
        search,
        authorId,
        includeExpired,
        page: nextPage,
      })
      pageRef.current = nextPage
      setPosts((current) => {
        // Guard against duplicates when a post shifts between pages.
        const seen = new Set(current.map((post) => post.id))
        return [...current, ...rows.filter((row) => !seen.has(row.id))]
      })
      setHasMore(rows.length === PAGE_SIZE)
      await loadVotes(rows)
    } catch (caught) {
      console.error('Failed to load more', caught)
    } finally {
      setLoadingMore(false)
    }
  }, [authorId, categorySlug, hasMore, includeExpired, loadVotes, loadingMore, search, sort])

  const applyVote = useCallback((postId: string, nextVote: number, nextScore: number) => {
    setVotes((current) => ({ ...current, [postId]: nextVote }))
    setPosts((current) =>
      current.map((post) => (post.id === postId ? { ...post, score: nextScore } : post)),
    )
  }, [])

  return { posts, votes, loading, loadingMore, hasMore, error, loadMore, applyVote, refresh }
}
