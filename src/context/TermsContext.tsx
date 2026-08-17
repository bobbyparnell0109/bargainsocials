import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { TERMS_STORAGE_KEY } from '@/lib/constants'

interface TermsContextValue {
  /** Has this visitor accepted the guidelines? */
  accepted: boolean
  /** Is the modal currently on screen? */
  isOpen: boolean
  /** Force the modal open, e.g. from a footer link. */
  open: () => void
  close: () => void
  accept: () => Promise<void>
  /**
   * Gate for actions that need acceptance (posting, commenting). Returns true
   * when the caller may proceed; otherwise opens the modal and returns false.
   */
  requireAcceptance: () => boolean
}

const TermsContext = createContext<TermsContextValue | undefined>(undefined)

function readLocalFlag(): boolean {
  try {
    return window.localStorage.getItem(TERMS_STORAGE_KEY) === 'true'
  } catch {
    // Private browsing or blocked storage — fall back to showing the modal.
    return false
  }
}

function writeLocalFlag() {
  try {
    window.localStorage.setItem(TERMS_STORAGE_KEY, 'true')
  } catch {
    /* ignore */
  }
}

export function TermsProvider({ children }: { children: ReactNode }) {
  const { user, profile, loading, hasAcceptedTerms, acceptTerms } = useAuth()
  const [localAccepted, setLocalAccepted] = useState(readLocalFlag)
  const [isOpen, setIsOpen] = useState(false)

  // A signed-in member's acceptance lives in the database, so it follows them
  // across devices. Anonymous visitors are tracked with a localStorage flag.
  const accepted = user ? hasAcceptedTerms : localAccepted

  useEffect(() => {
    if (loading) return
    // Wait for the profile before judging a signed-in user, otherwise the modal
    // flashes on every page load.
    if (user && !profile) return

    if (!accepted) setIsOpen(true)
  }, [accepted, loading, user, profile])

  const accept = useCallback(async () => {
    writeLocalFlag()
    setLocalAccepted(true)

    if (user && !hasAcceptedTerms) {
      await acceptTerms()
    }

    setIsOpen(false)
  }, [acceptTerms, hasAcceptedTerms, user])

  const requireAcceptance = useCallback(() => {
    if (accepted) return true
    setIsOpen(true)
    return false
  }, [accepted])

  const value = useMemo<TermsContextValue>(
    () => ({
      accepted,
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      accept,
      requireAcceptance,
    }),
    [accepted, isOpen, accept, requireAcceptance],
  )

  return <TermsContext.Provider value={value}>{children}</TermsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTerms() {
  const context = useContext(TermsContext)
  if (!context) throw new Error('useTerms must be used inside a TermsProvider')
  return context
}
