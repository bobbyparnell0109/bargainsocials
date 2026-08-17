import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { ProfileRow } from '@/lib/database.types'

interface SignUpArgs {
  email: string
  password: string
  username: string
  acceptedTerms: boolean
}

interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: ProfileRow | null
  loading: boolean
  isAdmin: boolean
  /** Signed-in members only — anonymous acceptance is tracked separately. */
  hasAcceptedTerms: boolean
  signUp: (args: SignUpArgs) => Promise<{ needsEmailConfirmation: boolean }>
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  acceptTerms: () => Promise<void>
  refreshProfile: () => Promise<void>
  updateProfile: (patch: Partial<ProfileRow>) => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [loading, setLoading] = useState(true)
  const mounted = useRef(true)

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Failed to load profile', error)
      return
    }

    if (mounted.current) setProfile(data ?? null)
  }, [])

  useEffect(() => {
    mounted.current = true

    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted.current) return
        setSession(data.session)
        if (data.session?.user) await loadProfile(data.session.user.id)
      })
      .finally(() => {
        if (mounted.current) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted.current) return
      setSession(nextSession)

      // Supabase advises against awaiting inside this callback, so the profile
      // fetch is deferred to a fresh tick.
      if (nextSession?.user) {
        setTimeout(() => {
          void loadProfile(nextSession.user.id)
        }, 0)
      } else {
        setProfile(null)
      }
    })

    return () => {
      mounted.current = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signUp = useCallback(
    async ({ email, password, username, acceptedTerms }: SignUpArgs) => {
      if (!acceptedTerms) {
        throw new Error('You need to accept the community guidelines to join.')
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // Consumed by the handle_new_user() trigger, which writes the
          // profile row and stamps terms_accepted_at.
          data: { username, terms_accepted: true },
          emailRedirectTo: `${window.location.origin}/`,
        },
      })

      if (error) throw error

      return { needsEmailConfirmation: !data.session }
    },
    [],
  )

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` },
    })
    if (error) throw error
  }, [])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (session?.user) await loadProfile(session.user.id)
  }, [loadProfile, session])

  const acceptTerms = useCallback(async () => {
    if (!session?.user) return

    const acceptedAt = new Date().toISOString()
    const { error } = await supabase
      .from('profiles')
      .update({ terms_accepted_at: acceptedAt })
      .eq('id', session.user.id)

    if (error) throw error

    setProfile((current) =>
      current ? { ...current, terms_accepted_at: acceptedAt } : current,
    )
  }, [session])

  const updateProfile = useCallback(
    async (patch: Partial<ProfileRow>) => {
      if (!session?.user) throw new Error('You need to be signed in.')

      const { error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', session.user.id)

      if (error) throw error

      setProfile((current) => (current ? { ...current, ...patch } : current))
    },
    [session],
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isAdmin: profile?.role === 'admin',
      hasAcceptedTerms: Boolean(profile?.terms_accepted_at),
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      acceptTerms,
      refreshProfile,
      updateProfile,
    }),
    [
      session,
      profile,
      loading,
      signUp,
      signIn,
      signInWithGoogle,
      signOut,
      acceptTerms,
      refreshProfile,
      updateProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside an AuthProvider')
  return context
}
