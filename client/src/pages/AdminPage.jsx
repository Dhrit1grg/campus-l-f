import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, Package, Users } from 'lucide-react';
import { adminApi } from '../api/admin.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, Input, Select, Skeleton, Tabs } from '../components/ui/index.js';

function BarList({ title, rows = [], barColor = 'var(--brand)' }) {
  const max = Math.max(1, ...rows.map(r => r.count || 0));
  return (
    <Card>
      <div className="stack-md">
        <h3>{title}</h3>
        {rows.length === 0 ? (
          <p className="text-sm text-muted">No data yet.</p>
        ) : (
          <div className="stack-sm">
            {rows.map(r => (
              <div key={r._id} className="stack-xs">
                <div className="row-between text-sm">
                  <span>{r._id}</span>
                  <strong className="tabular">{r.count}</strong>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: 'var(--surface-2)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.round((r.count / max) * 100)}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: barColor
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('analytics');
  const [userSearch, setUserSearch] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [catName, setCatName] = useState('');
  const debouncedSearch = useDebounce(userSearch, 250);

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.stats
  });
  const { data: usersData } = useQuery({
    queryKey: ['admin-users', debouncedSearch],
    queryFn: () => adminApi.users(1, debouncedSearch),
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
              {[
                { label: 'Active users', val: stats?.totalUsers || 0, icon: Users, bg: 'var(--surface-2)' },
                { label: 'Total reports', val: stats?.totalItems || 0, icon: Package, bg: 'var(--brand-tint)' },
                { label: 'Returned items', val: stats?.returnedItems || 0, icon: CheckCircle2, bg: 'var(--found-tint)' },
                { label: 'Return rate', val: `${stats?.returnRate || 0}%`, icon: BarChart3, bg: 'var(--brand-tint)' }
              ].map(tile => {
                const Icon = tile.icon;
                return (
                  <Card key={tile.label} compact>
                    <div className="row-md">
                      <span
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 10,
                          background: tile.bg,
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0
                        }}
                      >
                        <Icon size={18} strokeWidth={1.75} />
                      </span>
                      <div className="stack-xs">
                        <span className="text-xs text-muted">{tile.label}</span>
                        <strong className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
                          {tile.val}
                        </strong>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            <div className="grid-responsive">
              <BarList title="Hotspots by zone" rows={stats?.byZone || []} barColor="var(--brand)" />
              <BarList title="Top categories" rows={stats?.byCategory || []} barColor="var(--found)" />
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
                    onClick={() =>
                      adminApi
                        .toggleItem(flag.targetId, 'hide')
                        .then(() => queryClient.invalidateQueries({ queryKey: ['admin-flags'] }))
                    }
                  >
                    Hide item
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      adminApi
                        .toggleItem(flag.targetId, 'restore')
                        .then(() => queryClient.invalidateQueries({ queryKey: ['admin-flags'] }))
                    }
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
        <div className="stack-md">
          <Card compact>
            <Input
              placeholder="Search users by name or campus email…"
              value={userSearch}
              onChange={e => setUserSearch(e.target.value)}
            />
          </Card>
          <div className="stack-sm">
            {(usersData?.data || []).map(u => (
              <Card key={u._id} compact>
                <div className="row-between row-wrap">
                  <div className="stack-xs">
                    <div className="row-sm">
                      <strong>{u.name}</strong>
                      <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                        {u.status}
                      </Badge>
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
                        updateUser(u._id, {
                          status: u.status === 'active' ? 'suspended' : 'active'
                        })
                      }
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'content' && (
        <div className="grid-responsive">
          <Card>
            <div className="stack-md">
              <h3>Campus zones</h3>
              <form className="row-sm" onSubmit={addZone}>
                <Input
                  placeholder="New zone name"
                  value={zoneName}
                  onChange={e => setZoneName(e.target.value)}
                />
                <Button type="submit" size="sm">
                  Add
                </Button>
              </form>
              <div className="row-xs row-wrap">
                {(zonesData?.data || []).map(z => (
                  <Badge key={z._id} variant="neutral">
                    {z.name}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>
          <Card>
            <div className="stack-md">
              <h3>Categories</h3>
              <form className="row-sm" onSubmit={addCategory}>
                <Input
                  placeholder="New category"
                  value={catName}
                  onChange={e => setCatName(e.target.value)}
                />
                <Button type="submit" size="sm">
                  Add
                </Button>
              </form>
              <div className="row-xs row-wrap">
                {(catsData?.data || []).map(c => (
                  <Badge key={c._id} variant="neutral">
                    {c.name}
                  </Badge>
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
                  <strong className="font-mono text-xs">{entry.action}</strong> · {entry.entityType}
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
