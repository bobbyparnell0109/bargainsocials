import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useFeed } from '@/hooks/useFeed'
import { PostList } from '@/components/PostList'
import { Avatar } from '@/components/ui/Avatar'
import { EmptyState, PageLoader } from '@/components/ui/Feedback'
import { formatDate } from '@/lib/format'
import type { ProfileRow } from '@/lib/database.types'
import { PlusIcon, ShieldIcon } from '@/components/ui/Icons'

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-ink-50 px-3 py-2">
      <span className="text-lg font-extrabold tabular-nums text-ink-950">{value}</span>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">
        {label}
      </span>
    </div>
  )
}

function BioEditor({ profile }: { profile: ProfileRow }) {
  const { updateProfile } = useAuth()
  const [editing, setEditing] = useState(false)
  const [bio, setBio] = useState(profile.bio ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!editing) {
    return (
      <div className="flex flex-col items-center gap-1.5">
        {profile.bio && (
          <p className="max-w-md text-center text-sm leading-relaxed text-ink-600">
            {profile.bio}
          </p>
        )}
        <button
          type="button"
          className="text-xs font-semibold text-bay-700 hover:underline"
          onClick={() => setEditing(true)}
        >
          {profile.bio ? 'Edit bio' : 'Add a bio'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <textarea
        className="input min-h-[72px] resize-y text-sm"
        value={bio}
        maxLength={300}
        onChange={(event) => setBio(event.target.value)}
        placeholder="Tell people what kind of bargains you hunt for."
      />
      {error && <p className="form-error">{error}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className="btn-ghost px-3 py-1.5 text-xs"
          onClick={() => {
            setBio(profile.bio ?? '')
            setEditing(false)
            setError(null)
          }}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary px-4 py-1.5 text-sm"
          disabled={saving}
          onClick={async () => {
            setSaving(true)
            setError(null)
            try {
              await updateProfile({ bio: bio.trim() || null })
              setEditing(false)
            } catch {
              setError('We could not save your bio.')
            } finally {
              setSaving(false)
            }
          }}
        >
          Save
        </button>
      </div>
    </div>
  )
}

export function ProfilePage() {
  const { username } = useParams<{ username: string }>()
  const { profile: currentProfile } = useAuth()

  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(true)

  const isOwnProfile = currentProfile?.username === profile?.username

  useEffect(() => {
    if (!username) return
    let active = true
    setLoading(true)

    supabase
      .from('profiles')
      .select('*')
      .ilike('username', username)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        if (error) console.error('Failed to load profile', error)
        setProfile(data ?? null)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [username])

  // The signed-in owner sees their expired posts too; visitors see live ones.
  const feed = useFeed(
    useMemo(
      () => ({
        sort: 'new' as const,
        // `null` parks the query until the profile resolves.
        authorId: profile?.id ?? null,
        includeExpired: true,
      }),
      [profile?.id],
    ),
  )

  // Keep the displayed reputation in step with the account menu after voting.
  const displayedProfile = isOwnProfile && currentProfile ? currentProfile : profile

  if (loading) return <PageLoader label="Loading profile" />

  if (!displayedProfile) {
    return (
      <EmptyState
        icon={<span className="text-2xl">👻</span>}
        title="No such member"
        description={`We could not find anyone called "${username}".`}
        action={
          <Link to="/" className="btn-primary">
            Back to the feed
          </Link>
        }
      />
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <section className="card flex flex-col items-center gap-3 px-4 py-6">
        <Avatar
          username={displayedProfile.username}
          avatarUrl={displayedProfile.avatar_url}
          size="lg"
        />

        <div className="flex flex-col items-center gap-1">
          <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink-950">
            {displayedProfile.username}
            {displayedProfile.role === 'admin' && (
              <span className="chip bg-bay-100 text-bay-800">
                <ShieldIcon className="h-3 w-3" />
                Moderator
              </span>
            )}
          </h1>
          <p className="text-xs text-ink-400">
            Member since {formatDate(displayedProfile.created_at)}
          </p>
        </div>

        {isOwnProfile ? (
          <BioEditor profile={displayedProfile} />
        ) : (
          displayedProfile.bio && (
            <p className="max-w-md text-center text-sm leading-relaxed text-ink-600">
              {displayedProfile.bio}
            </p>
          )
        )}

        <div className="grid w-full max-w-xs grid-cols-2 gap-2 pt-1">
          <Stat label="Reputation" value={displayedProfile.reputation_points} />
          <Stat
            label="Bargains"
            // Only the loaded page is counted, so say "20+" rather than imply
            // that is the total.
            value={feed.loading ? '—' : `${feed.posts.length}${feed.hasMore ? '+' : ''}`}
          />
        </div>
      </section>

      <div>
        <h2 className="mb-3 text-base font-extrabold text-ink-950">
          {isOwnProfile ? 'Your bargains' : `Bargains from ${displayedProfile.username}`}
        </h2>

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
            <EmptyState
              icon={<span className="text-2xl">🏷️</span>}
              title={isOwnProfile ? 'You have not posted yet' : 'Nothing posted yet'}
              description={
                isOwnProfile
                  ? 'Spotted something good? Share it with the community and start earning reputation.'
                  : 'This member has not shared a bargain so far.'
              }
              action={
                isOwnProfile ? (
                  <Link to="/submit" className="btn-primary">
                    <PlusIcon className="h-4 w-4" />
                    Post a bargain
                  </Link>
                ) : undefined
              }
            />
          }
        />
      </div>
    </div>
  )
}
