import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PolicySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-base font-extrabold text-ink-950">{title}</h2>
      <div className="flex flex-col gap-2 text-[15px] leading-relaxed text-ink-600">
        {children}
      </div>
    </section>
  )
}

interface PolicyLayoutProps {
  title: string
  intro: string
  updated: string
  children: ReactNode
  footer?: ReactNode
}

export function PolicyLayout({ title, intro, updated, children, footer }: PolicyLayoutProps) {
  return (
    <div className="flex flex-col gap-5">
      <Link to="/" className="text-sm font-semibold text-bay-700 hover:underline">
        ← Back to the feed
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
          {title}
        </h1>
        <p className="text-[15px] leading-relaxed text-ink-600">{intro}</p>
        <p className="text-xs text-ink-400">Last updated {updated}</p>
      </header>

      <div className="card flex flex-col gap-6 p-5 sm:p-6">{children}</div>

      {footer && <div className="flex justify-center pb-2">{footer}</div>}

      <p className="text-center text-sm text-ink-500">
        Questions about these rules? Contact the moderators through the report button on any
        post.
      </p>
    </div>
  )
}
