import { supabase } from './supabase'
import { sanitiseSearchTerm } from './format'
import type { SortKey } from './constants'
import type { PostWithStats } from './database.types'

export const PAGE_SIZE = 20

export interface FeedQuery {
  sort: SortKey
  categorySlug?: string | null
  search?: string
  authorId?: string | null
  page?: number
  /** Profile pages show a member's expired posts too. */
  includeExpired?: boolean
}

export async function fetchFeed({
  sort,
  categorySlug,
  search,
  authorId,
  page = 0,
  includeExpired = false,
}: FeedQuery): Promise<PostWithStats[]> {
  let query = supabase.from('posts_with_stats').select('*').eq('status', 'active')

  if (categorySlug) query = query.eq('category_slug', categorySlug)
  if (authorId) query = query.eq('user_id', authorId)

  const term = sanitiseSearchTerm(search ?? '')
  if (term) {
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`)
  }

  switch (sort) {
    case 'new':
      query = query.order('created_at', { ascending: false })
      break

    case 'expiring':
      // Only deals with a deadline still ahead of us, soonest first.
      query = query
        .not('expires_at', 'is', null)
        .eq('is_expired', false)
        .order('expires_at', { ascending: true })
      break

    case 'discussed':
      query = query
        .order('comment_count', { ascending: false })
        .order('created_at', { ascending: false })
      break

    case 'hot':
    default:
      query = query.order('hot_score', { ascending: false })
      break
  }

  if (!includeExpired && sort !== 'expiring') {
    // `is_expired` is false for posts that never had an end date, so this keeps
    // dead deals out of the browse experience without hiding evergreen ones.
    query = query.eq('is_expired', false)
  }

  const from = page * PAGE_SIZE
  const { data, error } = await query.range(from, from + PAGE_SIZE - 1)

  if (error) throw error
  return data ?? []
}

/** Returns a map of post id → the signed-in user's vote value. */
export async function fetchUserVotes(
  userId: string,
  postIds: string[],
): Promise<Record<string, number>> {
  if (postIds.length === 0) return {}

  const { data, error } = await supabase
    .from('votes')
    .select('post_id, value')
    .eq('user_id', userId)
    .in('post_id', postIds)

  if (error) throw error

  const map: Record<string, number> = {}
  for (const vote of data ?? []) map[vote.post_id] = vote.value
  return map
}
