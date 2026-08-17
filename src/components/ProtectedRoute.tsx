import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { PageLoader } from './ui/Feedback'

/** Requires a signed-in member; `adminOnly` also requires the admin role. */
export function ProtectedRoute({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, profile, loading, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader label="Checking your account" />

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  // Wait for the profile before judging the role, so admins are not bounced.
  if (adminOnly && !profile) return <PageLoader label="Checking your account" />

  if (adminOnly && !isAdmin) return <Navigate to="/" replace />

  return <Outlet />
}
