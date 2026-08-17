import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { TermsProvider } from '@/context/TermsContext'
import { Layout } from '@/components/Layout'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { SetupNotice } from '@/components/SetupNotice'
import { isSupabaseConfigured } from '@/lib/supabase'
import { FeedPage } from '@/pages/FeedPage'
import { PostDetailPage } from '@/pages/PostDetailPage'
import { SubmitPage } from '@/pages/SubmitPage'
import { CategoryPage } from '@/pages/CategoryPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { LoginPage } from '@/pages/LoginPage'
import { SignupPage } from '@/pages/SignupPage'
import { TermsPage } from '@/pages/TermsPage'
import { GuidelinesPage } from '@/pages/GuidelinesPage'
import { AdminPage } from '@/pages/AdminPage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export default function App() {
  if (!isSupabaseConfigured) return <SetupNotice />

  return (
    <BrowserRouter>
      <AuthProvider>
        <TermsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<FeedPage />} />
              <Route path="post/:id" element={<PostDetailPage />} />
              <Route path="category/:slug" element={<CategoryPage />} />
              <Route path="profile/:username" element={<ProfilePage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="guidelines" element={<GuidelinesPage />} />

              {/* Posting requires an account; the terms gate lives inside the page. */}
              <Route element={<ProtectedRoute />}>
                <Route path="submit" element={<SubmitPage />} />
              </Route>

              <Route element={<ProtectedRoute adminOnly />}>
                <Route path="admin" element={<AdminPage />} />
              </Route>

              <Route path="404" element={<NotFoundPage />} />
              <Route path="*" element={<Navigate to="/404" replace />} />
            </Route>
          </Routes>
        </TermsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
