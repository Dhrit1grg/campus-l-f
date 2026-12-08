import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  FileCheck2,
  FolderKanban,
  Home,
  LogOut,
  Map,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles
} from 'lucide-react';
import { matchesApi } from '../../api/matches.js';
import { claimsApi } from '../../api/claims.js';
import { Avatar, Badge, Button } from '../ui/index.js';
import { Logo } from '../ui/Logo.jsx';

const navItems = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/browse', label: 'Browse', icon: Search },
  { to: '/app/map', label: 'Campus map', icon: Map },
  { to: '/app/matches', label: 'Matches', icon: Sparkles, countKey: 'matches' },
  { to: '/app/my-reports', label: 'My reports', icon: FolderKanban },
  { to: '/app/claims', label: 'Claims', icon: FileCheck2, countKey: 'claims' },
  { to: '/app/notifications', label: 'Notifications', icon: Bell }
];

export function Sidebar({ user, onSignOut }) {
  const { data: matchData } = useQuery({
    queryKey: ['my-matches'],
    queryFn: matchesApi.mine,
    enabled: Boolean(user)
  });
  const { data: claimData } = useQuery({
    queryKey: ['claims', 'all'],
    queryFn: () => claimsApi.list(),
    enabled: Boolean(user)
  });

  const counts = {
    matches: (matchData?.data || []).length,
    claims: (claimData?.data || []).filter(c =>
      ['pending', 'proof_submitted', 'approved'].includes(c.status)
    ).length
  };

  return (
    <aside className="app-sidebar" aria-label="Primary navigation">
      <div className="app-sidebar__top">
        <NavLink to="/app" style={{ padding: '4px 6px' }} aria-label="Findly Campus home">
          <Logo size="sm" />
        </NavLink>

        <NavLink to="/app/report" className="app-sidebar__cta">
          <Plus size={18} strokeWidth={2} />
          <span>Report an item</span>
        </NavLink>

        <nav className="app-nav">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
                }
              >
                <span className="app-nav__link-inner">
                  <Icon size={19} strokeWidth={1.75} />
                  <span>{item.label}</span>
                </span>
                {item.countKey && counts[item.countKey] > 0 && (
                  <Badge variant="neutral" className="tabular">
                    {counts[item.countKey]}
                  </Badge>
                )}
              </NavLink>
            );
          })}

          {(user?.role === 'security' || user?.role === 'admin') && (
            <NavLink
              to="/app/security"
              className={({ isActive }) =>
                `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
              }
            >
              <span className="app-nav__link-inner">
                <Shield size={19} strokeWidth={1.75} />
                <span>Security desk</span>
              </span>
            </NavLink>
          )}

          {user?.role === 'admin' && (
            <NavLink
              to="/app/admin"
              className={({ isActive }) =>
                `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
              }
            >
              <span className="app-nav__link-inner">
                <Shield size={19} strokeWidth={1.75} />
                <span>Admin</span>
              </span>
            </NavLink>
          )}
        </nav>
      </div>

      <div className="app-sidebar__footer">
        <NavLink
          to="/app/settings"
          className={({ isActive }) =>
            `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
          }
        >
          <span className="app-nav__link-inner">
            <Settings size={19} strokeWidth={1.75} />
            <span>Settings</span>
          </span>
        </NavLink>

        <div className="app-user-card">
          <NavLink to="/app/profile" className="row-sm" style={{ minWidth: 0, flex: 1 }}>
            <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
            <div className="stack-xs" style={{ minWidth: 0 }}>
              <strong
                className="text-xs"
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user?.name || 'Student'}
              </strong>
              <div>
                <Badge variant="neutral">{user?.role || 'user'}</Badge>
              </div>
            </div>
          </NavLink>
          <Button
            variant="ghost"
            size="sm"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={1.75} />
          </Button>
        </div>
      </div>
    </aside>
  );
}
