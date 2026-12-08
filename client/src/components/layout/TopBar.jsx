import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Moon, Search, Sun } from 'lucide-react';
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
  const searchRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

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

        <Link
          to="/app/notifications"
          aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
          style={{
            position: 'relative',
            width: 40,
            height: 40,
            borderRadius: 'var(--radius-sm)',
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
        </Link>

        <Link to="/app/profile" aria-label="Account profile" style={{ paddingLeft: 4 }}>
          <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
        </Link>
      </div>
    </header>
  );
}
