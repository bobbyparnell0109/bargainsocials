import { classNames } from '@/lib/format'

const SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-20 w-20 text-2xl',
} as const

interface AvatarProps {
  username: string
  avatarUrl?: string | null
  size?: keyof typeof SIZES
  className?: string
}

/** Deterministic tint so each member keeps the same colour across the site. */
const TINTS = [
  'bg-bay-100 text-bay-800',
  'bg-flame-100 text-flame-800',
  'bg-amber-100 text-amber-800',
  'bg-violet-100 text-violet-800',
  'bg-sky-100 text-sky-800',
  'bg-rose-100 text-rose-800',
]

function tintFor(username: string) {
  let hash = 0
  for (let i = 0; i < username.length; i += 1) {
    hash = (hash * 31 + username.charCodeAt(i)) % 1_000_003
  }
  return TINTS[hash % TINTS.length]
}

export function Avatar({ username, avatarUrl, size = 'md', className }: AvatarProps) {
  const initials = username.slice(0, 2).toUpperCase()

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt=""
        loading="lazy"
        className={classNames(
          'shrink-0 rounded-full object-cover ring-1 ring-ink-950/5',
          SIZES[size],
          className,
        )}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={classNames(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-ink-950/5',
        SIZES[size],
        tintFor(username),
        className,
      )}
    >
      {initials}
    </span>
  )
}
