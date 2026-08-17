import type { ReactNode } from 'react'
import { classNames } from '@/lib/format'

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={classNames('animate-spin', className ?? 'h-5 w-5')}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Loading"
    >
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4Z"
      />
    </svg>
  )
}

export function PageLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-400">
      <Spinner className="h-7 w-7" />
      <p className="text-sm font-medium">{label}…</p>
    </div>
  )
}

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-bay-50 text-bay-600">
        {icon ?? <span className="text-2xl">🔍</span>}
      </div>
      <h3 className="text-base font-extrabold text-ink-900">{title}</h3>
      <p className="max-w-sm text-sm leading-relaxed text-ink-500">{description}</p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  )
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-flame-50 text-2xl">
        ⚠️
      </div>
      <h3 className="text-base font-extrabold text-ink-900">Something went wrong</h3>
      <p className="max-w-sm text-sm text-ink-500">{message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-1" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="card flex gap-3 p-3">
      <div className="skeleton h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-28" />
      <div className="flex flex-1 flex-col gap-2 py-1">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
        <div className="mt-auto flex gap-2">
          <div className="skeleton h-6 w-16 rounded-full" />
          <div className="skeleton h-6 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}
