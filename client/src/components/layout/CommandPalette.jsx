import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  Bell,
  Command,
  FileCheck2,
  FolderKanban,
  Home,
  Map,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  User
} from 'lucide-react';
import { itemsApi } from '../../api/items.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { Badge, Input, Modal } from '../ui/index.js';

export function CommandPalette({ user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 200);
  const pendingGRef = useRef(false);
  const gTimerRef = useRef(null);

  const actions = useMemo(() => {
    const base = [
      { label: 'Home', keys: ['G', 'H'], to: '/app', icon: Home },
      { label: 'Browse reports', keys: ['G', 'B'], to: '/app/browse', icon: Search },
      { label: 'Report an item', keys: ['G', 'R'], to: '/app/report', icon: Plus },
      { label: 'Campus map', keys: ['G', 'P'], to: '/app/map', icon: Map },
      { label: 'Smart matches', keys: ['G', 'M'], to: '/app/matches', icon: Sparkles },
      { label: 'My reports & saved', keys: ['G', 'Y'], to: '/app/my-reports', icon: FolderKanban },
      { label: 'Claims & chats', keys: ['G', 'C'], to: '/app/claims', icon: FileCheck2 },
      { label: 'Notifications', keys: ['G', 'N'], to: '/app/notifications', icon: Bell },
      { label: 'Profile', keys: ['G', 'U'], to: '/app/profile', icon: User },
      { label: 'Settings', keys: ['G', 'S'], to: '/app/settings', icon: Settings }
    ];
    if (user?.role === 'security' || user?.role === 'admin') {
      base.push({ label: 'Security desk', keys: [], to: '/app/security', icon: Shield });
    }
    if (user?.role === 'admin') {
      base.push({ label: 'Admin console', keys: [], to: '/app/admin', icon: Shield });
    }
    return base;
  }, [user?.role]);

  const { data: searchData } = useQuery({
    queryKey: ['cmd-search', debounced],
    queryFn: () => itemsApi.list({ search: debounced, pageSize: 5 }),
    enabled: open && debounced.trim().length >= 2
  });

  useEffect(() => {
    function onOpenEvent() {
      setOpen(true);
    }

    function onKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      const inField =
        tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
        return;
      }

      if (inField || open) return;

      if (e.key === '?') {
        e.preventDefault();
        setOpen(true);
        return;
      }

      const key = e.key.toLowerCase();
      if (pendingGRef.current) {
        pendingGRef.current = false;
        clearTimeout(gTimerRef.current);
        const map = {
          h: '/app',
          b: '/app/browse',
          r: '/app/report',
          p: '/app/map',
          m: '/app/matches',
          y: '/app/my-reports',
          c: '/app/claims',
          n: '/app/notifications',
          u: '/app/profile',
          s: '/app/settings'
        };
        if (map[key]) {
          e.preventDefault();
          navigate(map[key]);
        }
        return;
      }

      if (key === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        pendingGRef.current = true;
        clearTimeout(gTimerRef.current);
        gTimerRef.current = setTimeout(() => {
          pendingGRef.current = false;
        }, 900);
      }
    }

    window.addEventListener('findly:open-cmd', onOpenEvent);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('findly:open-cmd', onOpenEvent);
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(gTimerRef.current);
    };
  }, [navigate, open]);

  const filteredActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(a => a.label.toLowerCase().includes(q));
  }, [actions, query]);

  const foundItems = searchData?.data || [];

  function go(to) {
    setOpen(false);
    setQuery('');
    navigate(to);
  }

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Quick jump & keyboard shortcuts">
      <div className="stack-md">
        <Input
          placeholder="Search pages or type 2+ letters to find reports…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />

        {foundItems.length > 0 && (
          <div className="stack-xs">
            <span className="cmd-section-title">Matching reports</span>
            {foundItems.map(item => (
              <button
                key={item._id}
                type="button"
                onClick={() => go(`/app/items/${item._id}`)}
                className="cmd-item"
              >
                <span className="row-sm" style={{ minWidth: 0 }}>
                  <ArrowUpRight size={15} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <strong>{item.title}</strong> · {item.zone}
                  </span>
                </span>
                <Badge variant={item.type === 'lost' ? 'lost' : 'found'}>{item.type}</Badge>
              </button>
            ))}
          </div>
        )}

        <div className="stack-xs">
          <span className="cmd-section-title">Go to page</span>
          <div
            style={{
              display: 'grid',
              gap: 4,
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              maxHeight: 260,
              overflowY: 'auto'
            }}
          >
            {filteredActions.map(action => {
              const Icon = action.icon;
              return (
                <button
                  key={action.to}
                  type="button"
                  onClick={() => go(action.to)}
                  className="cmd-item"
                >
                  <span className="row-sm">
                    <Icon size={16} strokeWidth={1.75} />
                    <span>{action.label}</span>
                  </span>
                  {action.keys.length > 0 && (
                    <span className="row-xs" style={{ gap: 4 }}>
                      {action.keys.map(k => (
                        <kbd key={k} className="cmd-kbd">
                          {k}
                        </kbd>
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="row-between row-wrap text-xs text-muted"
          style={{ paddingTop: 'var(--space-2)', borderTop: '1px solid var(--border)' }}
        >
          <span className="row-xs">
            <Command size={13} /> Open with <kbd className="cmd-kbd">Ctrl K</kbd> or{' '}
            <kbd className="cmd-kbd">?</kbd>
          </span>
          <span>
            Focus search: <kbd className="cmd-kbd">/</kbd>
          </span>
        </div>
      </div>
    </Modal>
  );
}
