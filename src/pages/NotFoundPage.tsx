import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/ui/Feedback'

export function NotFoundPage() {
  return (
    <div className="py-10">
      <EmptyState
        icon={<span className="text-2xl">🧭</span>}
        title="Page not found"
        description="That page does not exist. It may have moved, or the link might be out of date."
        action={
          <Link to="/" className="btn-primary">
            Back to the feed
          </Link>
        }
      />
    </div>
  )
}
