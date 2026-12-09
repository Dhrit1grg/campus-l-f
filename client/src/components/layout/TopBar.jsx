import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, Moon, Search, Sun } from 'lucide-react';
import { notificationsApi } from '../../api/notifications.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { Avatar, Button } from '../ui/index.js';
import { Logo } from '../ui/Logo.jsx';

const ROUTE_TITLES = {
  '/app': 'Home',
  '/app/report': 'Report an item',
  '/app/browse': 'Browse reports',
  '/app/matches': 'Smart matches',
  '/app/my-reports': 'My reports',
  '/app/claims': 'Claims',
  '/app/notifications': 'Notifications',
  '/app/profile': 'Profile',
  '/app/settings': 'Settings',
  '/app/security': 'Security desk',
  '/app/admin': 'Admin console'
};

export function TopBar({ user, unreadCount = 0 }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const searchRef = useRef(null);
  const bellRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pathname } = useLocation();

  const { data: recentNotifs } = useQuery({
    queryKey: ['notifications', 'popover'],
    queryFn: () => notificationsApi.list({ page: 1 }),
    enabled: bellOpen
  });

  useEffect(() => {
    function handleOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) setBellOpen(false);
    }
    if (bellOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [bellOpen]);

  const currentTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith('/app/items/')
      ? 'Item detail'
      : pathname.startsWith('/app/claims/')
        ? 'Claim detail'
        : 'Findly');

  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        event.target?.isContentEditable
      ) {
        return;
      }
      if (event.key === '/') {
        event.preventDefault();
        searchRef.current?.focus();
      } else if (event.key === 'n') {
        event.preventDefault();
        navigate('/app/report');
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  function handleSearch(e) {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/app/browse?search=${encodeURIComponent(trimmed)}` : '/app/browse');
  }

  return (
    <header className="app-topbar">
      <Link to="/app" className="app-topbar__mobile-logo" aria-label="Findly Campus home">
        <Logo size="sm" showCampus={false} />
      </Link>
      <span className="app-topbar__crumb">{currentTitle}</span>

      <form className="app-topbar__search" onSubmit={handleSearch} role="search">
        <Search size={16} strokeWidth={1.75} className="app-topbar__search-icon" aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search lost and found items"
          placeholder="Search items, zones, clues…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <kbd className="app-topbar__kbd" aria-hidden="true">
          /
        </kbd>
      </form>

      <div className="row-xs">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => window.dispatchEvent(new CustomEvent('findly:open-cmd'))}
          aria-label="Open quick jump and keyboard shortcuts"
          title="Quick jump (Ctrl+K)"
        >
          <span className="text-xs">Quick jump</span>
          <kbd className="cmd-kbd">Ctrl K</kbd>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {resolvedTheme === 'dark' ? (
            <Sun size={18} strokeWidth={1.75} />
          ) : (
            <Moon size={18} strokeWidth={1.75} />
          )}
        </Button>

        <div ref={bellRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setBellOpen(o => !o)}
            aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
            aria-expanded={bellOpen}
            style={{
              position: 'relative',
              width: 40,
              height: 40,
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: bellOpen ? 'var(--surface-2)' : 'transparent',
              display: 'grid',
              placeItems: 'center'
            }}
          >
            <Bell size={18} strokeWidth={1.75} />
            {unreadCount > 0 && (
              <span
                className="tabular"
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  minWidth: 17,
                  height: 17,
                  borderRadius: 999,
                  background: 'var(--brand)',
                  color: '#1C1B18',
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'grid',
                  placeItems: 'center',
                  padding: '0 4px'
                }}
              >
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: 'min(340px, 90vw)',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-3)',
                padding: 'var(--space-3)',
                zIndex: 50
              }}
              className="stack-sm"
            >
              <div className="row-between">
                <strong className="text-sm">Notifications</strong>
                <button
                  type="button"
                  className="link-inline text-xs row-xs"
                  onClick={async () => {
                    await notificationsApi.markAllRead();
                    queryClient.invalidateQueries({ queryKey: ['notifications'] });
                    queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
                  }}
                >
                  <CheckCheck size={13} /> Mark all read
                </button>
              </div>
              {(recentNotifs?.data || []).slice(0, 5).map(n => (
                <Link
                  key={n._id}
                  to={n.link || '/app/notifications'}
                  onClick={async () => {
                    setBellOpen(false);
                    if (!n.readAt) {
                      await notificationsApi.markRead(n._id).catch(() => {});
                      queryClient.invalidateQueries({ queryKey: ['notifications'] });
                      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
                    }
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: n.readAt ? 'transparent' : 'var(--brand-tint)'
                  }}
                  className="stack-xs"
                >
                  <strong className="text-xs">{n.title}</strong>
                  <span className="text-xs text-muted">{n.body}</span>
                </Link>
              ))}
              {!(recentNotifs?.data || []).length && (
                <span className="text-xs text-muted" style={{ padding: '8px 4px' }}>
                  Nothing new. Enjoy the quiet.
                </span>
              )}
              <Link
                to="/app/notifications"
                onClick={() => setBellOpen(false)}
                className="inline-link text-xs"
                style={{ textAlign: 'center', paddingTop: 4 }}
              >
                View all notifications →
              </Link>
            </div>
          )}
        </div>

        <Link to="/app/profile" aria-label="Account profile" style={{ paddingLeft: 4 }}>
          <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
        </Link>
      </div>
    </header>
  );
}
