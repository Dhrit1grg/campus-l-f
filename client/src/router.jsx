import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { Skeleton } from './components/ui/index.js';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const SecurityPage = lazy(() => import('./pages/SecurityPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const ReportPage = lazy(() => import('./pages/ReportPage.jsx'));
const BrowsePage = lazy(() => import('./pages/BrowsePage.jsx'));
const CampusMapPage = lazy(() => import('./pages/CampusMapPage.jsx'));
const ItemDetailPage = lazy(() => import('./pages/ItemDetailPage.jsx'));
const MyReportsPage = lazy(() => import('./pages/MyReportsPage.jsx'));
const MatchesPage = lazy(() => import('./pages/MatchesPage.jsx'));
const ClaimsPage = lazy(() => import('./pages/ClaimsPage.jsx'));
const ClaimDetailPage = lazy(() => import('./pages/ClaimDetailPage.jsx'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage.jsx'));
const DevUiPage = lazy(() => import('./pages/DevUiPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

function PageFallback() {
  return (
    <div className="container-max stack-md" style={{ padding: 'var(--space-6)' }}>
      <Skeleton height={32} width="40%" />
      <Skeleton height={160} />
    </div>
  );
}

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function RoleRoute({ roles = [], children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles.length && !roles.includes(user.role || 'user')) {
    return <Navigate to="/app" replace />;
  }
  return children;
}

function PublicHome() {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (user) return <Navigate to="/app" replace />;
  return <LandingPage />;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (user) return <Navigate to="/app" replace />;
  return children;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<PublicHome />} />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <AuthPage initialMode="login" />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <AuthPage initialMode="register" />
            </GuestOnly>
          }
        />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dev/ui" element={<DevUiPage />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<HomePage />} />
          <Route path="report" element={<ReportPage />} />
          <Route path="browse" element={<BrowsePage />} />
          <Route path="map" element={<CampusMapPage />} />
          <Route path="matches" element={<MatchesPage />} />
          <Route path="claims" element={<ClaimsPage />} />
          <Route path="claims/:id" element={<ClaimDetailPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="items/:id" element={<ItemDetailPage />} />
          <Route path="my-reports" element={<MyReportsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<ProfilePage />} />
          <Route
            path="security"
            element={
              <RoleRoute roles={['security', 'admin']}>
                <SecurityPage />
              </RoleRoute>
            }
          />
          <Route
            path="admin"
            element={
              <RoleRoute roles={['admin']}>
                <AdminPage />
              </RoleRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
