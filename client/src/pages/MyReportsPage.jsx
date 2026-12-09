import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, FolderKanban, Plus, Trash2 } from 'lucide-react';
import { authApi } from '../api/auth.js';
import { itemsApi } from '../api/items.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Button, Card, EmptyState, Skeleton, Tabs } from '../components/ui/index.js';

export default function MyReportsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['my-items'],
    queryFn: itemsApi.mine
  });
  const { data: savedData, isLoading: loadingSaved } = useQuery({
    queryKey: ['saved-items'],
    queryFn: authApi.savedItems
  });
  const { data: alertsData, isLoading: loadingAlerts } = useQuery({
    queryKey: ['saved-alerts'],
    queryFn: authApi.savedAlerts
  });

  const allItems = data?.items || [];
  const savedItems = savedData?.items || [];
  const alerts = alertsData?.alerts || [];
  const items =
    tab === 'saved'
      ? savedItems
      : allItems.filter(item => {
          if (tab === 'open') return item.status === 'open';
          if (tab === 'claimed') return ['claimed', 'verified'].includes(item.status);
          if (tab === 'closed') return ['returned', 'closed', 'expired'].includes(item.status);
          return true;
        });
  const busyLoading = tab === 'saved' ? loadingSaved : tab === 'alerts' ? loadingAlerts : isLoading;

  async function removeAlert(alertId) {
    try {
      await authApi.deleteSavedAlert(alertId);
      await queryClient.invalidateQueries({ queryKey: ['saved-alerts'] });
      toast.info('Search alert removed.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function act(id, action, msg) {
    try {
      await itemsApi[action](id);
      await queryClient.invalidateQueries({ queryKey: ['my-items'] });
      toast.success(msg);
    } catch (err) {
      toast.error(err.message);
    }
  }

  function toggleSelect(id) {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  }

  async function runBulk(action, label) {
    if (!selectedIds.length) return;
    setBulkBusy(true);
    try {
      const res = await itemsApi.bulk(selectedIds, action);
      setSelectedIds([]);
      await queryClient.invalidateQueries({ queryKey: ['my-items'] });
      await queryClient.invalidateQueries({ queryKey: ['items'] });
      toast.success(`${label} (${res.modifiedCount} updated).`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="YOUR ACTIVITY"
        title="My reports"
        description="Track your lost and found reports, verify claims, and close returned items."
        actions={
          <Link to="/app/report">
            <Button variant="accent">
              <Plus size={16} strokeWidth={2} /> Add report
            </Button>
          </Link>
        }
      />

      <Tabs
        tabs={[
          { key: 'all', label: `All (${allItems.length})` },
          {
            key: 'open',
            label: `Active (${allItems.filter(i => i.status === 'open').length})`
          },
          {
            key: 'claimed',
            label: `Claimed (${allItems.filter(i => ['claimed', 'verified'].includes(i.status)).length})`
          },
          {
            key: 'closed',
            label: `Returned / Closed (${allItems.filter(i => ['returned', 'closed', 'expired'].includes(i.status)).length})`
          },
          {
            key: 'saved',
            label: `Saved (${savedItems.length})`
          },
          {
            key: 'alerts',
            label: `Alerts (${alerts.length})`
          }
        ]}
        activeKey={tab}
        onChange={next => {
          setTab(next);
          setSelectedIds([]);
        }}
      />

      {tab === 'alerts' && !busyLoading && (
        <div className="stack-sm">
          {alerts.length === 0 ? (
            <EmptyState
              icon={<BellRing size={22} />}
              title="No search alerts yet"
              description="Filter or search in Browse and click “Save alert” to get notified when matching items are posted."
              action={
                <Link to="/app/browse">
                  <Button>Browse reports</Button>
                </Link>
              }
            />
          ) : (
            alerts.map(a => {
              const qs = new URLSearchParams();
              if (a.query) qs.set('search', a.query);
              if (a.type && a.type !== 'all') qs.set('type', a.type);
              if (a.category && a.category !== 'all') qs.set('category', a.category);
              if (a.zone && a.zone !== 'all') qs.set('zone', a.zone);
              return (
                <Card key={a._id} compact>
                  <div className="row-between row-wrap">
                    <div className="stack-xs">
                      <strong>{a.query ? `“${a.query}”` : 'Filtered alert'}</strong>
                      <span className="text-xs text-muted">
                        {[
                          a.type !== 'all' ? `Type: ${a.type}` : null,
                          a.category !== 'all' ? a.category : null,
                          a.zone !== 'all' ? a.zone : null
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'All campus reports'}
                      </span>
                    </div>
                    <div className="row-xs">
                      <Link to={`/app/browse?${qs.toString()}`}>
                        <Button size="sm" variant="secondary">
                          View matches
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete alert"
                        onClick={() => removeAlert(a._id)}
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {busyLoading && (
        <div className="grid-responsive">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={160} />
            </Card>
          ))}
        </div>
      )}

      {tab !== 'alerts' && !busyLoading && items.length === 0 && (
        <EmptyState
          icon={<FolderKanban size={22} />}
          title={
            tab === 'saved'
              ? 'No saved items yet'
              : tab === 'all'
                ? 'You haven’t posted yet'
                : 'Nothing in this tab'
          }
          description={
            tab === 'saved'
              ? 'Bookmark any report while browsing to keep track of it here.'
              : 'Create a lost or found report in under a minute.'
          }
          action={
            <Link to={tab === 'saved' ? '/app/browse' : '/app/report'}>
              <Button>{tab === 'saved' ? 'Browse reports' : 'Report an item'}</Button>
            </Link>
          }
        />
      )}

      {tab !== 'alerts' && !busyLoading && items.length > 0 && (
        <div className="stack-md">
          {tab !== 'saved' && (
            <Card compact>
              <div className="row-between row-wrap">
                <div className="row-sm">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setSelectedIds(
                        selectedIds.length === items.length ? [] : items.map(i => i._id)
                      )
                    }
                  >
                    {selectedIds.length === items.length ? 'Clear selection' : 'Select all'}
                  </Button>
                  {selectedIds.length > 0 && (
                    <span className="text-xs text-muted">{selectedIds.length} selected</span>
                  )}
                </div>
                {selectedIds.length > 0 && (
                  <div className="row-xs row-wrap">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={bulkBusy}
                      onClick={() => runBulk('close', 'Marked returned')}
                    >
                      Mark returned
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={bulkBusy}
                      onClick={() => runBulk('renew', 'Extended +30d')}
                    >
                      Renew +30d
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={bulkBusy}
                      onClick={() => runBulk('remove', 'Deleted selected')}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          )}
          <div className="grid-responsive">
            {items.map(item => (
              <ItemCard
                key={item._id}
                item={item}
                action={
                  <div className="row-xs row-wrap" style={{ alignItems: 'center' }}>
                    {tab !== 'saved' && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.title}`}
                        checked={selectedIds.includes(item._id)}
                        onChange={() => toggleSelect(item._id)}
                        style={{ width: 16, height: 16, cursor: 'pointer' }}
                      />
                    )}
                    <Link to={`/app/items/${item._id}`}>
                      <Button size="sm" variant="secondary">
                        View
                      </Button>
                    </Link>
                    {item.status === 'open' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => act(item._id, 'close', 'Report marked returned & closed.')}
                      >
                        Mark returned
                      </Button>
                    )}
                    {(item.status === 'expired' ||
                      (item.status === 'open' &&
                        item.expiresAt &&
                        new Date(item.expiresAt).getTime() - Date.now() < 7 * 86400000)) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => act(item._id, 'renew', 'Report extended for 30 more days.')}
                      >
                        Renew +30d
                      </Button>
                    )}
                    {item.status === 'claimed' && (
                      <Link to="/app/claims">
                        <Button size="sm">Review claim</Button>
                      </Link>
                    )}
                    {item.status === 'verified' && (
                      <Button
                        size="sm"
                        onClick={() => act(item._id, 'close', 'Report closed.')}
                      >
                        Confirm returned
                      </Button>
                    )}
                  </div>
                }
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
