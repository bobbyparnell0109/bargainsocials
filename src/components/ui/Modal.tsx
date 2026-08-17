import { useEffect, useRef, type ReactNode } from 'react'
import { classNames } from '@/lib/format'
import { CloseIcon } from './Icons'

interface ModalProps {
  open: boolean
  title: string
  children: ReactNode
  footer?: ReactNode
  /** Omitted for the terms modal, which must be accepted rather than dismissed. */
  onClose?: () => void
  size?: 'md' | 'lg'
}

export function Modal({ open, title, children, footer, onClose, size = 'md' }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && onClose) onClose()
    }

    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = originalOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-ink-950/60
                 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-4"
      role="presentation"
      onClick={(event) => {
        if (onClose && event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={classNames(
          'relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-pop',
          'animate-slide-up focus:outline-none sm:rounded-3xl',
          size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-md',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-5 py-4">
          <h2 className="text-lg font-extrabold text-ink-950">{title}</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="-m-1.5 rounded-lg p-1.5 text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"
              aria-label="Close"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="border-t border-ink-100 bg-ink-50/70 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
