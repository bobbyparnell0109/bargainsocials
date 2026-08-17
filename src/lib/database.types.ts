/**
 * Types mirroring supabase/migrations/20250101000000_init.sql.
 *
 * These are maintained by hand so the app type-checks without a live database.
 * If you change the schema, regenerate with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 */

export type UserRole = 'user' | 'admin'
export type SourceType = 'online' | 'carboot' | 'marketplace' | 'instore' | 'other'
export type PostStatus = 'active' | 'expired' | 'removed'
export type ReportTarget = 'post' | 'comment'
export type ReportStatus = 'pending' | 'reviewed'
export type ReportReason = 'spam' | 'offensive' | 'scam' | 'other'

export type ProfileRow = {
  id: string
  username: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  terms_accepted_at: string | null
  reputation_points: number
  role: UserRole
}

export type CategoryRow = {
  id: string
  name: string
  slug: string
}

export type PostRow = {
  id: string
  user_id: string
  title: string
  description: string
  price: number | null
  original_price: number | null
  discount_percent: number | null
  source_type: SourceType
  source_url: string | null
  image_url: string | null
  category_id: string | null
  created_at: string
  expires_at: string | null
  status: PostStatus
}

export type CommentRow = {
  id: string
  post_id: string
  user_id: string
  parent_comment_id: string | null
  body: string
  created_at: string
}

export type VoteRow = {
  id: string
  post_id: string
  user_id: string
  value: number
}

export type ReportRow = {
  id: string
  target_type: ReportTarget
  target_id: string
  reporter_id: string
  reason: ReportReason
  details: string | null
  created_at: string
  status: ReportStatus
}

/** A row of the `posts_with_stats` view: a post plus author, category and tallies. */
export type PostWithStats = PostRow & {
  author_username: string
  author_avatar_url: string | null
  author_reputation: number
  category_name: string | null
  category_slug: string | null
  score: number
  upvotes: number
  downvotes: number
  comment_count: number
  is_expired: boolean
  hot_score: number
}

/** A row of the `comments_with_author` view. */
export type CommentWithAuthor = CommentRow & {
  author_username: string
  author_avatar_url: string | null
}

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: Partial<Omit<ProfileRow, 'id'>> & { id: string }
        Update: Partial<ProfileRow>
        Relationships: []
      }
      categories: {
        Row: CategoryRow
        Insert: Omit<CategoryRow, 'id'> & { id?: string }
        Update: Partial<CategoryRow>
        Relationships: []
      }
      posts: {
        Row: PostRow
        Insert: Omit<PostRow, 'id' | 'created_at' | 'discount_percent' | 'status'> & {
          id?: string
          created_at?: string
          discount_percent?: number | null
          status?: PostStatus
        }
        Update: Partial<PostRow>
        Relationships: []
      }
      comments: {
        Row: CommentRow
        Insert: Omit<CommentRow, 'id' | 'created_at'> & {
          id?: string
          created_at?: string
        }
        Update: Partial<CommentRow>
        Relationships: []
      }
      votes: {
        Row: VoteRow
        Insert: Omit<VoteRow, 'id'> & { id?: string }
        Update: Partial<VoteRow>
        Relationships: []
      }
      reports: {
        Row: ReportRow
        Insert: Omit<ReportRow, 'id' | 'created_at' | 'status'> & {
          id?: string
          created_at?: string
          status?: ReportStatus
          details?: string | null
        }
        Update: Partial<ReportRow>
        Relationships: []
      }
    }
    Views: {
      posts_with_stats: {
        Row: PostWithStats
        Relationships: []
      }
      comments_with_author: {
        Row: CommentWithAuthor
        Relationships: []
      }
    }
    Functions: Record<never, never>
    Enums: {
      user_role: UserRole
      source_type: SourceType
      post_status: PostStatus
      report_target: ReportTarget
      report_status: ReportStatus
    }
    CompositeTypes: Record<never, never>
  }
}
