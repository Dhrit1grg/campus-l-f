import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Moon, Search, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';
import { Avatar, Button } from '../ui/index.js';

export function TopBar({ user, unreadCount = 0 }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const searchRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || event.target?.isContentEditable) {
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
      <form className="app-topbar__search" onSubmit={handleSearch} role="search">
        <Search size={16} aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search lost and found items"
          placeholder="Search items, zones, clues… ( / )"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </form>
      <div className="row-sm">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
        <Link
          to="/app/notifications"
          aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
          style={{ position: 'relative', padding: 8, display: 'inline-flex' }}
        >
          <Bell size={18} />
          {unreadCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: 4,
                right: 4,
                minWidth: 16,
                height: 16,
                borderRadius: 999,
                background: 'var(--color-danger)',
                color: '#fff',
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
        <Link to="/app/profile" className="row-xs" aria-label="Account profile">
          <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
        </Link>
      </div>
    </header>
  );
}
