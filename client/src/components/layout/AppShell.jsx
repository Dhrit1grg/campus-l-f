import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useIsFetching, useQuery } from '@tanstack/react-query';
import { securityApi } from '../../api/admin.js';
import { notificationsApi } from '../../api/notifications.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../hooks/useSocket.js';
import { PageLoader, TopProgressBar } from '../ui/index.js';
import { BottomNav } from './BottomNav.jsx';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import './layout.css';

export function AppShell() {
  const { user, signOut } = useAuth();
  const isFetching = useIsFetching();
  useSocket();

  const { data } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    enabled: Boolean(user),
    refetchInterval: 15_000
  });

  const isStaff = ['security', 'admin'].includes(user?.role);
  useQuery({
    queryKey: ['security-queue', ''],
    queryFn: () => securityApi.queue(''),
    enabled: Boolean(user && isStaff),
    staleTime: 0,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true
  });

  const unreadCount = data?.count || 0;

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) Findly Campus` : 'Findly Campus';
  }, [unreadCount]);

  return (
    <div className="app-shell">
      <TopProgressBar active={isFetching > 0} />
      <a href="#main-content" className="sr-only">
        Skip to content
      </a>
      <Sidebar user={user} onSignOut={signOut} />
      <div className="app-main">
        <TopBar user={user} unreadCount={unreadCount} />
        <main id="main-content" className="app-content">
          <Suspense fallback={<PageLoader label="Loading page…" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
