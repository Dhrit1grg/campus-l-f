import { NavLink } from 'react-router-dom';
import { FileCheck2, Home, Plus, Search, Sparkles } from 'lucide-react';

export function BottomNav() {
  return (
    <nav className="app-bottom-nav" aria-label="Mobile navigation">
      <NavLink
        to="/app"
        end
        className={({ isActive }) =>
          `app-bottom-nav__item ${isActive ? 'app-bottom-nav__item--active' : ''}`
        }
      >
        <Home size={20} />
        <span>Home</span>
      </NavLink>
      <NavLink
        to="/app/browse"
        className={({ isActive }) =>
          `app-bottom-nav__item ${isActive ? 'app-bottom-nav__item--active' : ''}`
        }
      >
        <Search size={20} />
        <span>Browse</span>
      </NavLink>
      <NavLink to="/app/report" className="app-bottom-nav__item" aria-label="Report an item">
        <span className="app-bottom-nav__cta">
          <Plus size={22} />
        </span>
        <span>Report</span>
      </NavLink>
      <NavLink
        to="/app/matches"
        className={({ isActive }) =>
          `app-bottom-nav__item ${isActive ? 'app-bottom-nav__item--active' : ''}`
        }
      >
        <Sparkles size={20} />
        <span>Matches</span>
      </NavLink>
      <NavLink
        to="/app/claims"
        className={({ isActive }) =>
          `app-bottom-nav__item ${isActive ? 'app-bottom-nav__item--active' : ''}`
        }
      >
        <FileCheck2 size={20} />
        <span>Claims</span>
      </NavLink>
    </nav>
  );
}
