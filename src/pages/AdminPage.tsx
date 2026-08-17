import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import type { CommentRow, PostRow, ReportRow, ReportStatus } from '@/lib/database.types'
import { classNames, timeAgo } from '@/lib/format'
import { EmptyState, PageLoader, Spinner } from '@/components/ui/Feedback'
import { CheckIcon, ShieldIcon } from '@/components/ui/Icons'
import { REPORT_REASONS } from '@/lib/constants'

interface ReportWithContext extends ReportRow {
  reporterUsername: string
  post?: PostRow
  comment?: CommentRow
}

function reasonLabel(reason: string) {
  return REPORT_REASONS.find((option) => option.value === reason)?.label ?? reason
}

export function AdminPage() {
  const { isAdmin } = useAuth()
  const [reports, setReports] = useState<ReportWithContext[]>([])
  const [filter, setFilter] = useState<ReportStatus>('pending')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data: rows, error: reportsError } = await supabase
      .from('reports')
      .select('*')
      .eq('status', filter)
      .order('created_at', { ascending: false })
      .limit(100)

    if (reportsError) {
      console.error('Failed to load reports', reportsError)
      setError('We could not load the moderation queue.')
      setLoading(false)
      return
    }

    const reportRows = rows ?? []
    const postIds = reportRows.filter((r) => r.target_type === 'post').map((r) => r.target_id)
    const commentIds = reportRows
      .filter((r) => r.target_type === 'comment')
      .map((r) => r.target_id)
    const reporterIds = [...new Set(reportRows.map((r) => r.reporter_id))]

    // Fetch the reported content and the reporters in one round each.
    const [posts, comments, reporters] = await Promise.all([
      postIds.length
        ? supabase.from('posts').select('*').in('id', postIds)
        : Promise.resolve({ data: [] as PostRow[] }),
      commentIds.length
        ? supabase.from('comments').select('*').in('id', commentIds)
        : Promise.resolve({ data: [] as CommentRow[] }),
      reporterIds.length
        ? supabase.from('profiles').select('id, username').in('id', reporterIds)
        : Promise.resolve({ data: [] as { id: string; username: string }[] }),
    ])

    const postMap = new Map((posts.data ?? []).map((post) => [post.id, post]))
    const commentMap = new Map((comments.data ?? []).map((comment) => [comment.id, comment]))
    const reporterMap = new Map(
      (reporters.data ?? []).map((profile) => [profile.id, profile.username]),
    )

    setReports(
      reportRows.map((report) => ({
        ...report,
        reporterUsername: reporterMap.get(report.reporter_id) ?? 'deleted user',
        post: report.target_type === 'post' ? postMap.get(report.target_id) : undefined,
        comment: report.target_type === 'comment' ? commentMap.get(report.target_id) : undefined,
      })),
    )
    setLoading(false)
  }, [filter])

  useEffect(() => {
    if (isAdmin) void load()
  }, [isAdmin, load])

  async function markReviewed(report: ReportWithContext) {
    // Close every open report against the same item, not just this one.
    await supabase
      .from('reports')
      .update({ status: 'reviewed' })
      .eq('target_type', report.target_type)
      .eq('target_id', report.target_id)
  }

  async function approve(report: ReportWithContext) {
    setBusyId(report.id)
    setError(null)
    try {
      await markReviewed(report)
      setReports((current) => current.filter((item) => item.id !== report.id))
    } catch (caught) {
      console.error(caught)
      setError('That action did not go through. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(report: ReportWithContext) {
    const label = report.target_type === 'post' ? 'post' : 'comment'
    if (!window.confirm(`Remove this ${label}? The author will no longer see it in the feed.`)) {
      return
    }

    setBusyId(report.id)
    setError(null)

    try {
      if (report.target_type === 'post') {
        // Soft delete: the author and admins can still see it, nobody else can.
        const { error: updateError } = await supabase
          .from('posts')
          .update({ status: 'removed' })
          .eq('id', report.target_id)
        if (updateError) throw updateError
      } else {
        const { error: deleteError } = await supabase
          .from('comments')
          .delete()
          .eq('id', report.target_id)
        if (deleteError) throw deleteError
      }

      await markReviewed(report)
      setReports((current) => current.filter((item) => item.id !== report.id))
    } catch (caught) {
      console.error(caught)
      setError('That action did not go through. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={<span className="text-2xl">🔒</span>}
        title="Moderators only"
        description="This page is restricted to accounts with the admin role."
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
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-ink-950">
          <ShieldIcon className="h-6 w-6 text-bay-600" />
          Moderation queue
        </h1>
        <p className="mt-0.5 text-sm text-ink-500">
          Reported posts and comments. Keeping an item closes every report against it.
        </p>
      </div>

      <div className="flex gap-1">
        {(['pending', 'reviewed'] as ReportStatus[]).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={classNames(
              'rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize transition',
              filter === value
                ? 'bg-ink-950 text-white'
                : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50',
            )}
          >
            {value}
          </button>
        ))}
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <PageLoader label="Loading reports" />
      ) : reports.length === 0 ? (
        <EmptyState
          icon={<CheckIcon className="h-6 w-6" />}
          title={filter === 'pending' ? 'Nothing to review' : 'No reviewed reports yet'}
          description={
            filter === 'pending'
              ? 'The queue is empty — the community is behaving itself.'
              : 'Reports you have actioned will show up here.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((report) => {
            const missing = !report.post && !report.comment
            return (
              <li key={report.id} className="card flex flex-col gap-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip bg-flame-100 text-flame-800">
                    {reasonLabel(report.reason)}
                  </span>
                  <span className="chip bg-ink-100 text-ink-700 capitalize">
                    {report.target_type}
                  </span>
                  <span className="text-xs text-ink-400">
                    reported by{' '}
                    <Link
                      to={`/profile/${report.reporterUsername}`}
                      className="font-semibold text-ink-600 hover:underline"
                    >
                      {report.reporterUsername}
                    </Link>{' '}
                    {timeAgo(report.created_at)}
                  </span>
                </div>

                {report.details && (
                  <p className="rounded-xl bg-ink-50 px-3.5 py-2.5 text-sm italic text-ink-600">
                    “{report.details}”
                  </p>
                )}

                {missing ? (
                  <p className="text-sm text-ink-400">
                    The reported content has already been deleted.
                  </p>
                ) : report.post ? (
                  <div className="rounded-xl border border-ink-100 p-3">
                    <Link
                      to={`/post/${report.post.id}`}
                      className="text-sm font-bold text-ink-900 hover:text-bay-700"
                    >
                      {report.post.title}
                    </Link>
                    <p className="mt-1 line-clamp-2-fallback text-sm text-ink-500">
                      {report.post.description}
                    </p>
                    {report.post.status === 'removed' && (
                      <p className="mt-2 text-xs font-bold uppercase tracking-wide text-flame-700">
                        Already removed
                      </p>
                    )}
                  </div>
                ) : report.comment ? (
                  <div className="rounded-xl border border-ink-100 p-3">
                    <p className="whitespace-pre-wrap text-sm text-ink-700">
                      {report.comment.body}
                    </p>
                    <Link
                      to={`/post/${report.comment.post_id}`}
                      className="mt-2 inline-block text-xs font-semibold text-bay-700 hover:underline"
                    >
                      View in context →
                    </Link>
                  </div>
                ) : null}

                {filter === 'pending' && (
                  <div className="flex gap-2 border-t border-ink-100 pt-3">
                    <button
                      type="button"
                      className="btn-secondary flex-1"
                      onClick={() => approve(report)}
                      disabled={busyId === report.id}
                    >
                      {busyId === report.id ? (
                        <Spinner className="h-4 w-4" />
                      ) : (
                        <CheckIcon className="h-4 w-4" />
                      )}
                      Keep it
                    </button>
                    <button
                      type="button"
                      className="btn-danger flex-1"
                      onClick={() => remove(report)}
                      disabled={busyId === report.id || missing}
                    >
                      Remove {report.target_type}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
