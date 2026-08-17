import { Link } from 'react-router-dom'
import { classNames, formatPrice, timeUntil } from '@/lib/format'
import { sourceMeta } from '@/lib/constants'
import type { SourceType } from '@/lib/database.types'
import { ClockIcon, TagIcon } from './ui/Icons'

/** The loudest thing on a card — the whole point of the site. */
export function DiscountBadge({
  percent,
  size = 'md',
}: {
  percent: number
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <span
      className={classNames(
        'inline-flex items-center rounded-lg bg-flame-500 font-extrabold uppercase tracking-tight text-white shadow-sm',
        size === 'sm' && 'px-1.5 py-0.5 text-[10px]',
        size === 'md' && 'px-2 py-1 text-xs',
        size === 'lg' && 'px-3 py-1.5 text-base',
      )}
    >
      {percent}% off
    </span>
  )
}

export function PriceRow({
  price,
  originalPrice,
  size = 'md',
}: {
  price: number | null
  originalPrice: number | null
  size?: 'md' | 'lg'
}) {
  const current = formatPrice(price)
  const was = formatPrice(originalPrice)

  if (!current && !was) return null

  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      {current && (
        <span
          className={classNames(
            'font-extrabold text-bay-700',
            size === 'lg' ? 'text-2xl' : 'text-lg',
          )}
        >
          {current}
        </span>
      )}
      {was && was !== current && (
        <span
          className={classNames(
            'font-medium text-ink-400 line-through',
            size === 'lg' ? 'text-base' : 'text-sm',
          )}
        >
          {was}
        </span>
      )}
    </div>
  )
}

export function SourceChip({ value }: { value: SourceType }) {
  const meta = sourceMeta(value)
  return (
    <span className="chip bg-ink-100 text-ink-700">
      <span aria-hidden="true">{meta.emoji}</span>
      {meta.short}
    </span>
  )
}

export function CategoryChip({ name, slug }: { name: string | null; slug: string | null }) {
  if (!name) return null

  const content = (
    <>
      <TagIcon className="h-3 w-3" />
      {name}
    </>
  )

  if (!slug) return <span className="chip bg-bay-50 text-bay-700">{content}</span>

  return (
    <Link
      to={`/category/${slug}`}
      onClick={(event) => event.stopPropagation()}
      className="chip bg-bay-50 text-bay-700 transition hover:bg-bay-100"
    >
      {content}
    </Link>
  )
}

export function ExpiryChip({ expiresAt, expired }: { expiresAt: string; expired: boolean }) {
  return (
    <span
      className={classNames(
        'chip',
        expired ? 'bg-ink-200 text-ink-600' : 'bg-amber-50 text-amber-700',
      )}
    >
      <ClockIcon className="h-3 w-3" />
      {expired ? 'Expired' : timeUntil(expiresAt)}
    </span>
  )
}
