import { NavLink } from 'react-router-dom';
import {
  Bell,
  FileCheck2,
  FolderKanban,
  Home,
  LogOut,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  User
} from 'lucide-react';
import { Button } from '../ui/index.js';

const navItems = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/report', label: 'Report item', icon: PlusCircle },
  { to: '/app/browse', label: 'Browse', icon: Search },
  { to: '/app/matches', label: 'Matches', icon: Sparkles },
  { to: '/app/my-reports', label: 'My reports', icon: FolderKanban },
  { to: '/app/claims', label: 'Claims', icon: FileCheck2 },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/profile', label: 'Profile', icon: User }
];

export function Sidebar({ user, onSignOut }) {
  return (
    <aside className="app-sidebar" aria-label="Primary navigation">
      <div>
        <NavLink to="/app" className="app-brand">
          <span className="app-brand__mark">F</span>
          <span>Findly</span>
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
                <Icon size={18} />
                <span>{item.label}</span>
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
              <Shield size={18} />
              <span>Security desk</span>
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink
              to="/app/admin"
              className={({ isActive }) =>
                `app-nav__link ${isActive ? 'app-nav__link--active' : ''}`
              }
            >
              <Shield size={18} />
              <span>Admin</span>
            </NavLink>
          )}
        </nav>
      </div>
      <Button variant="ghost" fullWidth onClick={onSignOut}>
        <LogOut size={16} />
        Sign out
      </Button>
    </aside>
  );
}
