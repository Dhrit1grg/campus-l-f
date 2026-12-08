import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, Input, Select, Skeleton, Tabs } from '../components/ui/index.js';

export default function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('analytics');
  const [zoneName, setZoneName] = useState('');
  const [catName, setCatName] = useState('');

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.stats
  });
  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminApi.users(1),
    enabled: tab === 'users'
  });
  const { data: flagsData } = useQuery({
    queryKey: ['admin-flags'],
    queryFn: () => adminApi.flags(1),
    enabled: tab === 'moderation'
  });
  const { data: zonesData } = useQuery({
    queryKey: ['admin-zones'],
    queryFn: adminApi.zones,
    enabled: tab === 'content'
  });
  const { data: catsData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: adminApi.categories,
    enabled: tab === 'content'
  });
  const { data: auditData } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => adminApi.audit(1),
    enabled: tab === 'audit'
  });

  async function updateUser(id, payload) {
    try {
      await adminApi.updateUser(id, payload);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User updated.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function addZone(e) {
    e.preventDefault();
    if (!zoneName.trim()) return;
    try {
      await adminApi.createZone({ name: zoneName.trim() });
      setZoneName('');
      await queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      toast.success('Zone added.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function addCategory(e) {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await adminApi.createCategory({ name: catName.trim() });
      setCatName('');
      await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      toast.success('Category added.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="ADMINISTRATION"
        title="Campus Admin Console"
        description="Analytics, moderation queue, user roles, zones/categories, and audit logs."
      />

      <Tabs
        tabs={[
          { key: 'analytics', label: 'Analytics' },
          { key: 'moderation', label: 'Moderation' },
          { key: 'users', label: 'Users' },
          { key: 'content', label: 'Zones & Categories' },
          { key: 'audit', label: 'Audit Log' }
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'analytics' &&
        (loadingStats ? (
          <Skeleton height={180} />
        ) : (
          <div className="stack-md">
            <div className="grid-responsive grid-responsive-4">
              <Card compact>
                <span className="text-xs text-muted">Active users</span>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{stats?.totalUsers || 0}</div>
              </Card>
              <Card compact>
                <span className="text-xs text-muted">Total reports</span>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{stats?.totalItems || 0}</div>
              </Card>
              <Card compact>
                <span className="text-xs text-muted">Returned items</span>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{stats?.returnedItems || 0}</div>
              </Card>
              <Card compact>
                <span className="text-xs text-muted">Return rate</span>
                <div style={{ fontSize: 'var(--text-2xl)', fontWeight: 700 }}>{stats?.returnRate || 0}%</div>
              </Card>
            </div>

            <div className="grid-responsive">
              <Card>
                <div className="stack-sm">
                  <h3>Hotspots by zone</h3>
                  {(stats?.byZone || []).map(z => (
                    <div key={z._id} className="row-between text-sm">
                      <span>{z._id}</span>
                      <strong>{z.count}</strong>
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <div className="stack-sm">
                  <h3>Top categories</h3>
                  {(stats?.byCategory || []).map(c => (
                    <div key={c._id} className="row-between text-sm">
                      <span>{c._id}</span>
                      <strong>{c.count}</strong>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        ))}

      {tab === 'moderation' && (
        <div className="stack-sm">
          {(flagsData?.data || []).length === 0 && (
            <Card>
              <p className="text-sm text-muted">No open abuse reports.</p>
            </Card>
          )}
          {(flagsData?.data || []).map(flag => (
            <Card key={flag._id} compact>
              <div className="row-between row-wrap">
                <div className="stack-xs">
                  <strong>Reason: {flag.reason}</strong>
                  <span className="text-xs text-muted">{flag.details || 'No extra details'}</span>
                </div>
                <div className="row-xs">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => adminApi.toggleItem(flag.targetId, 'hide').then(() => queryClient.invalidateQueries({ queryKey: ['admin-flags'] }))}
                  >
                    Hide item
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => adminApi.toggleItem(flag.targetId, 'restore').then(() => queryClient.invalidateQueries({ queryKey: ['admin-flags'] }))}
                  >
                    Restore
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="stack-sm">
          {(usersData?.data || []).map(u => (
            <Card key={u._id} compact>
              <div className="row-between row-wrap">
                <div className="stack-xs">
                  <div className="row-sm">
                    <strong>{u.name}</strong>
                    <Badge variant={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge>
                  </div>
                  <span className="text-xs text-muted">{u.email}</span>
                </div>
                <div className="row-sm">
                  <Select
                    value={u.role}
                    onChange={e => updateUser(u._id, { role: e.target.value })}
                    options={['user', 'security', 'admin']}
                  />
                  <Button
                    size="sm"
                    variant={u.status === 'active' ? 'danger' : 'secondary'}
                    onClick={() =>
                      updateUser(u._id, { status: u.status === 'active' ? 'suspended' : 'active' })
                    }
                  >
                    {u.status === 'active' ? 'Suspend' : 'Activate'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'content' && (
        <div className="grid-responsive">
          <Card>
            <div className="stack-md">
              <h3>Campus zones</h3>
              <form className="row-sm" onSubmit={addZone}>
                <Input placeholder="New zone name" value={zoneName} onChange={e => setZoneName(e.target.value)} />
                <Button type="submit" size="sm">Add</Button>
              </form>
              <div className="row-xs row-wrap">
                {(zonesData?.data || []).map(z => (
                  <Badge key={z._id} variant="neutral">{z.name}</Badge>
                ))}
              </div>
            </div>
          </Card>
          <Card>
            <div className="stack-md">
              <h3>Categories</h3>
              <form className="row-sm" onSubmit={addCategory}>
                <Input placeholder="New category" value={catName} onChange={e => setCatName(e.target.value)} />
                <Button type="submit" size="sm">Add</Button>
              </form>
              <div className="row-xs row-wrap">
                {(catsData?.data || []).map(c => (
                  <Badge key={c._id} variant="neutral">{c.name}</Badge>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <div className="stack-sm">
          {(auditData?.data || []).map(entry => (
            <Card key={entry._id} compact>
              <div className="row-between row-wrap text-sm">
                <span>
                  <strong>{entry.action}</strong> · {entry.entityType} ({entry.entityId})
                </span>
                <span className="text-xs text-muted">
                  {entry.actor?.email || 'system'} · {new Date(entry.createdAt).toLocaleString()}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
