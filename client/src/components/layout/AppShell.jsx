import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { BottomNav } from './BottomNav.jsx';
import { Sidebar } from './Sidebar.jsx';
import { TopBar } from './TopBar.jsx';
import './layout.css';

export function AppShell() {
  const { user, signOut } = useAuth();

  return (
    <div className="app-shell">
      <Sidebar user={user} onSignOut={signOut} />
      <div className="app-main">
        <TopBar user={user} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
