import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { AlertCircle, Bell, CheckCheck, Clock, KeyRound, Megaphone, MessageSquare, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { notificationsApi } from '../api/notifications.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, EmptyState, Skeleton, Tabs } from '../components/ui/index.js';

export default function NotificationsPage() {
  const [filter, setFilter] = useState('all');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: () => notificationsApi.list({ unread: filter === 'unread' })
  });

  const items = data?.data || [];

  function notifIcon(type) {
    if (type === 'match_found' || type === 'match') {
      return <Sparkles size={16} color="var(--brand)" />;
    }
    if (type === 'announcement') return <Megaphone size={16} color="var(--brand)" />;
    if (type === 'item_expiring') return <Clock size={16} color="var(--warning)" />;
    if (type === 'claim_rejected') return <AlertCircle size={16} color="var(--lost)" />;
    if (type === 'handover_done') return <KeyRound size={16} color="var(--found)" />;
    if (String(type).startsWith('claim')) return <ShieldCheck size={16} color="var(--brand)" />;
    if (type === 'message') return <MessageSquare size={16} color="var(--text-2)" />;
    return <Bell size={16} color="var(--text-3)" />;
  }

  const groups = [
    { label: 'Today', list: items.filter(n => isToday(new Date(n.createdAt))) },
    { label: 'Yesterday', list: items.filter(n => isYesterday(new Date(n.createdAt))) },
    {
      label: 'Earlier',
      list: items.filter(n => {
        const d = new Date(n.createdAt);
        return !isToday(d) && !isYesterday(d);
      })
    }
  ].filter(g => g.list.length > 0);

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: ['notifications'] });
    await queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
  }

  async function markAll() {
    await notificationsApi.markAllRead();
    await invalidate();
    toast.success('All caught up!');
  }

  async function markOne(id) {
    await notificationsApi.markRead(id);
    await invalidate();
  }

  async function removeOne(id) {
    await notificationsApi.remove(id);
    await invalidate();
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="INBOX"
        title="Notifications"
        description="Real-time alerts for matches, ownership claims, and handovers."
        actions={
          <Button variant="secondary" size="sm" onClick={markAll}>
            <CheckCheck size={16} /> Mark all read
          </Button>
        }
      />

      <Tabs
        tabs={[
          { key: 'all', label: 'All' },
          { key: 'unread', label: 'Unread' }
        ]}
        activeKey={filter}
        onChange={setFilter}
      />

      {isLoading && (
        <div className="stack-sm">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={54} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <EmptyState
          icon={<Bell size={22} />}
          title="No notifications"
          description="You’re all caught up."
        />
      )}

      {!isLoading && items.length > 0 && (
        <div className="stack-md">
          {groups.map(group => (
            <div key={group.label} className="stack-sm">
              <span className="eyebrow">{group.label}</span>
              {group.list.map(n => (
                <Card key={n._id} compact>
                  <div className="row-between row-wrap">
                    <Link
                      to={n.link || '/app'}
                      onClick={() => !n.readAt && markOne(n._id)}
                      className="row-sm"
                      style={{ flex: 1, minWidth: 200, alignItems: 'flex-start' }}
                    >
                      <span style={{ paddingTop: 2, flexShrink: 0 }}>{notifIcon(n.type)}</span>
                      <div className="stack-xs">
                        <div className="row-sm">
                          <strong>{n.title}</strong>
                          {!n.readAt && <Badge variant="primary">New</Badge>}
                        </div>
                        <span className="text-sm text-muted">{n.body}</span>
                        <span className="text-xs text-subtle">
                          {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="Delete notification"
                      onClick={() => removeOne(n._id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
