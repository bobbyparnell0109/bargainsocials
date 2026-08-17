import { useEffect, useRef, useState } from 'react'
import { SORT_OPTIONS, type SortKey } from '@/lib/constants'
import { useCategories } from '@/hooks/useCategories'
import { classNames } from '@/lib/format'
import { SearchIcon, CloseIcon } from './ui/Icons'

interface FeedControlsProps {
  sort: SortKey
  onSortChange: (sort: SortKey) => void
  search: string
  onSearchChange: (search: string) => void
  categorySlug: string | null
  onCategoryChange: (slug: string | null) => void
  /** The category page fixes the category, so its picker is hidden. */
  showCategories?: boolean
  autoFocusSearch?: boolean
}

export function FeedControls({
  sort,
  onSortChange,
  search,
  onSearchChange,
  categorySlug,
  onCategoryChange,
  showCategories = true,
  autoFocusSearch = false,
}: FeedControlsProps) {
  const { categories } = useCategories()
  const [draft, setDraft] = useState(search)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => setDraft(search), [search])

  useEffect(() => {
    if (autoFocusSearch) inputRef.current?.focus()
  }, [autoFocusSearch])

  // Debounce so typing does not fire a request per keystroke.
  useEffect(() => {
    if (draft === search) return
    const timer = window.setTimeout(() => onSearchChange(draft.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [draft, search, onSearchChange])

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        <input
          ref={inputRef}
          type="search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Search bargains…"
          aria-label="Search bargains"
          className="input pl-10 pr-10"
        />
        {draft && (
          <button
            type="button"
            onClick={() => {
              setDraft('')
              onSearchChange('')
              inputRef.current?.focus()
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-400 hover:bg-ink-100"
            aria-label="Clear search"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Sort">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={sort === option.value}
            onClick={() => onSortChange(option.value)}
            className={classNames(
              'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition',
              sort === option.value
                ? 'bg-ink-950 text-white'
                : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {showCategories && categories.length > 0 && (
        <div className="flex gap-1 overflow-x-auto no-scrollbar" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => onCategoryChange(null)}
            className={classNames(
              'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition',
              categorySlug === null
                ? 'bg-bay-600 text-white'
                : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50',
            )}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onCategoryChange(category.slug)}
              className={classNames(
                'shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition',
                categorySlug === category.slug
                  ? 'bg-bay-600 text-white'
                  : 'bg-white text-ink-600 ring-1 ring-ink-200 hover:bg-ink-50',
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
