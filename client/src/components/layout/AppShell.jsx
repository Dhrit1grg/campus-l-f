import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '../../api/notifications.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../hooks/useSocket.js';
import { BottomNav } from './BottomNav.jsx';
import { CommandPalette } from './CommandPalette.jsx';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import './layout.css';

export function AppShell() {
  const { user, signOut } = useAuth();
  useSocket();

  const { data } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: notificationsApi.unreadCount,
    enabled: Boolean(user)
  });

  const unreadCount = data?.count || 0;

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) Findly Campus` : 'Findly Campus';
  }, [unreadCount]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="sr-only">
        Skip to content
      </a>
      <Sidebar user={user} onSignOut={signOut} />
      <div className="app-main">
        <TopBar user={user} unreadCount={unreadCount} />
        <main id="main-content" className="app-content">
          <Outlet />
        </main>
      </div>
      <BottomNav />
      <CommandPalette user={user} />
    </div>
  );
}
