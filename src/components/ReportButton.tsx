import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ReportModal } from './ReportModal'
import { FlagIcon } from './ui/Icons'
import { useAuth } from '@/context/AuthContext'
import { classNames } from '@/lib/format'
import type { ReportTarget } from '@/lib/database.types'

interface ReportButtonProps {
  targetType: ReportTarget
  targetId: string
  className?: string
  label?: string
}

export function ReportButton({ targetType, targetId, className, label }: ReportButtonProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => (user ? setOpen(true) : navigate('/login'))}
        className={classNames(
          'inline-flex items-center gap-1 text-xs font-semibold text-ink-400 transition hover:text-flame-600',
          className,
        )}
      >
        <FlagIcon className="h-3.5 w-3.5" />
        {label ?? 'Report'}
      </button>

      <ReportModal
        open={open}
        onClose={() => setOpen(false)}
        targetType={targetType}
        targetId={targetId}
      />
    </>
  )
}
