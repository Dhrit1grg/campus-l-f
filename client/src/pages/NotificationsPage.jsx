import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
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
        <div className="stack-sm">
          {items.map(n => (
            <Card key={n._id} compact>
              <div className="row-between row-wrap">
                <Link
                  to={n.link || '/app'}
                  onClick={() => !n.readAt && markOne(n._id)}
                  className="stack-xs"
                  style={{ flex: 1, minWidth: 200 }}
                >
                  <div className="row-sm">
                    <strong>{n.title}</strong>
                    {!n.readAt && <Badge variant="primary">New</Badge>}
                  </div>
                  <span className="text-sm text-muted">{n.body}</span>
                  <span className="text-xs text-subtle">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                  </span>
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
      )}
    </div>
  );
}
