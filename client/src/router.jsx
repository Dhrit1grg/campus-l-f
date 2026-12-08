import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { ItemsProvider } from './context/ItemsContext.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { Skeleton } from './components/ui/index.js';
import AuthScreen from './components/AuthScreen.jsx';
import Dashboard from './components/Dashboard.jsx';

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
  if (!user) return <Navigate to="/" replace />;
  return children;
}

export function RoleRoute({ roles = [], children }) {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (!user) return <Navigate to="/" replace />;
  if (roles.length && !roles.includes(user.role || 'user')) {
    return <Navigate to="/app" replace />;
  }
  return children;
}

function HomeGate() {
  const { user, loading } = useAuth();
  if (loading) return <PageFallback />;
  if (!user) return <AuthScreen />;
  return (
    <ItemsProvider>
      <Dashboard />
    </ItemsProvider>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<HomeGate />} />
        <Route path="/dev/ui" element={<DevUiPage />} />
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <ItemsProvider>
                <Dashboard />
              </ItemsProvider>
            }
          />
          <Route
            path="*"
            element={
              <ItemsProvider>
                <Dashboard />
              </ItemsProvider>
            }
          />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
