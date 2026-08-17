import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useTerms } from '@/context/TermsContext'
import { classNames } from '@/lib/format'
import { Avatar } from './ui/Avatar'
import { TermsModal } from './TermsModal'
import { HomeIcon, PlusIcon, SearchIcon, ShieldIcon, UserIcon } from './ui/Icons'

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Bargain Bay home">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-bay-600 text-base font-black text-white">
        B
      </span>
      <span className="text-lg font-extrabold tracking-tight text-ink-950">
        Bargain<span className="text-bay-600">Bay</span>
      </span>
    </Link>
  )
}

function Header() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => setMenuOpen(false), [location.pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-3 px-4">
        <Logo />

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            to="/submit"
            className="btn-primary hidden px-3 py-2 sm:inline-flex"
            aria-label="Post a bargain"
          >
            <PlusIcon className="h-4 w-4" />
            Post a bargain
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className="btn-ghost px-2.5 py-2"
              aria-label="Moderation queue"
              title="Moderation queue"
            >
              <ShieldIcon className="h-5 w-5" />
            </Link>
          )}

          {user && profile ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((open) => !open)}
                className="flex items-center rounded-full p-0.5 transition hover:bg-ink-100"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <Avatar username={profile.username} avatarUrl={profile.avatar_url} />
              </button>

              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    aria-hidden="true"
                    onClick={() => setMenuOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-2xl border
                               border-ink-100 bg-white py-1 shadow-pop animate-fade-in"
                  >
                    <div className="border-b border-ink-100 px-4 py-2.5">
                      <p className="truncate text-sm font-bold text-ink-900">
                        {profile.username}
                      </p>
                      <p className="text-xs text-ink-500">
                        {profile.reputation_points} reputation
                      </p>
                    </div>
                    <Link
                      to={`/profile/${profile.username}`}
                      className="block px-4 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50"
                      role="menuitem"
                    >
                      My profile
                    </Link>
                    <Link
                      to="/submit"
                      className="block px-4 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50"
                      role="menuitem"
                    >
                      Post a bargain
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="block px-4 py-2.5 text-sm font-medium text-ink-700 hover:bg-ink-50"
                        role="menuitem"
                      >
                        Moderation queue
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full px-4 py-2.5 text-left text-sm font-medium text-flame-700 hover:bg-flame-50"
                      onClick={async () => {
                        await signOut()
                        navigate('/')
                      }}
                    >
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn-ghost px-3 py-2">
                Log in
              </Link>
              <Link to="/signup" className="btn-primary px-3 py-2 sm:hidden">
                Join
              </Link>
              <Link to="/signup" className="btn-secondary hidden px-3 py-2 sm:inline-flex">
                Join
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function BottomNav() {
  const { profile } = useAuth()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    classNames(
      'flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition',
      isActive ? 'text-bay-600' : 'text-ink-400',
    )

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-white/95 backdrop-blur sm:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label="Primary"
    >
      <div className="mx-auto flex max-w-3xl">
        <NavLink to="/" end className={linkClass}>
          <HomeIcon className="h-5 w-5" />
          Feed
        </NavLink>
        <NavLink to="/?focus=search" className={linkClass}>
          <SearchIcon className="h-5 w-5" />
          Search
        </NavLink>
        <NavLink to="/submit" className={linkClass}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bay-600 text-white shadow-sm">
            <PlusIcon className="h-5 w-5" />
          </span>
          <span className="sr-only">Post</span>
        </NavLink>
        <NavLink
          to={profile ? `/profile/${profile.username}` : '/login'}
          className={linkClass}
        >
          <UserIcon className="h-5 w-5" />
          {profile ? 'Profile' : 'Log in'}
        </NavLink>
      </div>
    </nav>
  )
}

function Footer() {
  const { open } = useTerms()

  return (
    <footer className="mt-12 border-t border-ink-100 bg-white pb-24 pt-8 sm:pb-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 px-4 text-sm text-ink-500">
        <Logo />
        <p className="max-w-md leading-relaxed">
          A family friendly UK community for genuine bargains. Deals are posted by members —
          always double check the price before you buy.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 font-medium">
          <Link to="/terms" className="hover:text-bay-700">
            Terms &amp; Conditions
          </Link>
          <Link to="/guidelines" className="hover:text-bay-700">
            Community Guidelines
          </Link>
          <button type="button" onClick={open} className="hover:text-bay-700">
            Review the rules
          </button>
        </div>
        <p className="text-xs text-ink-400">
          © {new Date().getFullYear()} Bargain Bay. Prices in GBP.
        </p>
      </div>
    </footer>
  )
}

export function Layout() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-24 pt-4 sm:pb-8">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
      <TermsModal />
    </div>
  )
}
