import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, CheckCircle2, Download, Edit3, Flag, Megaphone, Package, Shield, Users } from 'lucide-react';
import { adminApi } from '../api/admin.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { getItemThumb, handleItemImageError } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Tabs
} from '../components/ui/index.js';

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
  const [usersPage, setUsersPage] = useState(1);
  const [flagsPage, setFlagsPage] = useState(1);
  const [itemsPage, setItemsPage] = useState(1);
  const [itemSearch, setItemSearch] = useState('');
  const [itemStatus, setItemStatus] = useState('all');
  const [itemType, setItemType] = useState('all');
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditAction, setAuditAction] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [catName, setCatName] = useState('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastBusy, setBroadcastBusy] = useState(false);
  const [editMeta, setEditMeta] = useState(null);
  const [inspectUserId, setInspectUserId] = useState(null);
  const debouncedSearch = useDebounce(userSearch, 250);
  const debouncedItemSearch = useDebounce(itemSearch, 250);

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminApi.stats
  });
  const { data: allItemsData } = useQuery({
    queryKey: ['admin-items', itemsPage, debouncedItemSearch, itemStatus, itemType],
    queryFn: () =>
      adminApi.items(itemsPage, { search: debouncedItemSearch, status: itemStatus, type: itemType }),
    enabled: tab === 'reports'
  });
  const { data: usersData } = useQuery({
    queryKey: ['admin-users', usersPage, debouncedSearch],
    queryFn: () => adminApi.users(usersPage, debouncedSearch),
    enabled: tab === 'users'
  });
  const { data: inspectedData, isLoading: loadingInspect } = useQuery({
    queryKey: ['admin-user-activity', inspectUserId],
    queryFn: () => adminApi.userActivity(inspectUserId),
    enabled: Boolean(inspectUserId)
  });
  const { data: flagsData } = useQuery({
    queryKey: ['admin-flags', flagsPage],
    queryFn: () => adminApi.flags(flagsPage),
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
    queryKey: ['admin-audit', auditPage, auditAction],
    queryFn: () => adminApi.audit(auditPage, auditAction),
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

  async function sendBroadcast(e) {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
    setBroadcastBusy(true);
    try {
      const res = await adminApi.broadcast({
        title: broadcastTitle.trim(),
        body: broadcastBody.trim()
      });
      setBroadcastTitle('');
      setBroadcastBody('');
      toast.success(`Announcement sent to ${res.sentCount} active user(s).`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBroadcastBusy(false);
    }
  }

  async function saveMetaEdit(e) {
    e.preventDefault();
    if (!editMeta) return;
    try {
      if (editMeta.kind === 'zone') {
        const neighbors = Array.isArray(editMeta.neighbors) ? editMeta.neighbors : [];
        await adminApi.updateZone(editMeta.doc._id, {
          name: editMeta.name.trim(),
          neighbors,
          order: Number(editMeta.order || 0)
        });
        await queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
      } else {
        await adminApi.updateCategory(editMeta.doc._id, {
          name: editMeta.name.trim(),
          order: Number(editMeta.order || 0)
        });
        await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      }
      await queryClient.invalidateQueries({ queryKey: ['meta'] });
      toast.success(`${editMeta.kind === 'zone' ? 'Zone' : 'Category'} updated.`);
      setEditMeta(null);
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="ADMINISTRATION"
        title="Campus Admin Console"
        description="Analytics, all reports, moderation queue, user roles, announcements, and audit logs."
        actions={
          <div className="row-xs row-wrap">
            <a href="/api/admin/export.csv?type=items" download="findly-items-export.csv">
              <Button variant="secondary" size="sm">
                <Download size={15} /> Export Items CSV
              </Button>
            </a>
            <a href="/api/admin/export.csv?type=claims" download="findly-claims-export.csv">
              <Button variant="secondary" size="sm">
                <Download size={15} /> Export Claims CSV
              </Button>
            </a>
          </div>
        }
      />

      <Tabs
        tabs={[
          { key: 'analytics', label: 'Analytics' },
          { key: 'reports', label: 'All Reports' },
          { key: 'moderation', label: `Moderation${stats?.openFlags ? ` (${stats.openFlags})` : ''}` },
          { key: 'users', label: 'Users' },
          { key: 'content', label: 'Zones & Categories' },
          { key: 'broadcast', label: 'Broadcast' },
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
                { label: 'Return rate', val: `${stats?.returnRate || 0}%`, icon: BarChart3, bg: 'var(--brand-tint)' },
                { label: 'Active claims', val: stats?.pendingClaims || 0, icon: Shield, bg: 'var(--surface-2)' },
                { label: 'In security custody', val: stats?.inCustodyItems || 0, icon: Package, bg: 'var(--found-tint)' },
                { label: 'Open flags', val: stats?.openFlags || 0, icon: Flag, bg: 'var(--lost-tint)' }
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

      {tab === 'reports' && (
        <div className="stack-md">
          <Card compact>
            <div className="row-sm row-wrap">
              <div style={{ flex: 1, minWidth: 200 }}>
                <Input
                  placeholder="Search reports by title, zone, category…"
                  value={itemSearch}
                  onChange={e => {
                    setItemSearch(e.target.value);
                    setItemsPage(1);
                  }}
                />
              </div>
              <Select
                value={itemType}
                onChange={e => {
                  setItemType(e.target.value);
                  setItemsPage(1);
                }}
                options={[
                  { value: 'all', label: 'All types' },
                  { value: 'lost', label: 'Lost' },
                  { value: 'found', label: 'Found' }
                ]}
              />
              <Select
                value={itemStatus}
                onChange={e => {
                  setItemStatus(e.target.value);
                  setItemsPage(1);
                }}
                options={[
                  { value: 'all', label: 'All statuses' },
                  { value: 'open', label: 'Open' },
                  { value: 'claimed', label: 'Claimed' },
                  { value: 'verified', label: 'Verified' },
                  { value: 'returned', label: 'Returned' },
                  { value: 'closed', label: 'Closed' },
                  { value: 'removed', label: 'Removed' }
                ]}
              />
            </div>
          </Card>

          <Card compact>
            <div className="row-between row-wrap">
              <div className="row-sm">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    const visible = (allItemsData?.data || []).map(i => i._id);
                    setSelectedItemIds(selectedItemIds.length === visible.length ? [] : visible);
                  }}
                >
                  {selectedItemIds.length > 0 &&
                  selectedItemIds.length === (allItemsData?.data || []).length
                    ? 'Clear selection'
                    : 'Select all on page'}
                </Button>
                {selectedItemIds.length > 0 && (
                  <span className="text-xs text-muted">{selectedItemIds.length} selected</span>
                )}
              </div>
              {selectedItemIds.length > 0 && (
                <div className="row-xs row-wrap">
                  {[
                    { status: 'open', label: 'Reopen' },
                    { status: 'returned', label: 'Mark returned' },
                    { status: 'removed', label: 'Remove' }
                  ].map(act => (
                    <Button
                      key={act.status}
                      size="sm"
                      variant={act.status === 'removed' ? 'danger' : 'secondary'}
                      onClick={async () => {
                        const res = await adminApi.bulkItemStatus(selectedItemIds, act.status);
                        setSelectedItemIds([]);
                        await queryClient.invalidateQueries({ queryKey: ['admin-items'] });
                        await queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                        toast.success(`Updated ${res.modifiedCount} report(s).`);
                      }}
                    >
                      {act.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <div className="stack-sm">
            {(allItemsData?.data || []).map(item => (
              <Card key={item._id} compact>
                <div className="row-between row-wrap">
                  <div className="row-sm" style={{ flex: 1, minWidth: 240 }}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.title}`}
                      checked={selectedItemIds.includes(item._id)}
                      onChange={() =>
                        setSelectedItemIds(prev =>
                          prev.includes(item._id) ? prev.filter(x => x !== item._id) : [...prev, item._id]
                        )
                      }
                      style={{ width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }}
                    />
                    <img
                      src={getItemThumb(item)}
                      alt={item.title}
                      onError={e => handleItemImageError(e, item.category)}
                      style={{
                        width: 52,
                        height: 48,
                        borderRadius: 'var(--radius-sm)',
                        objectFit: 'cover',
                        flexShrink: 0
                      }}
                    />
                    <div className="stack-xs">
                      <div className="row-xs row-wrap">
                        <Link to={`/app/items/${item._id}`} className="link-inline">
                          <strong>{item.title}</strong>
                        </Link>
                        <Badge variant={item.type === 'lost' ? 'lost' : 'found'}>{item.type}</Badge>
                        <Badge variant="neutral">{item.status}</Badge>
                      </div>
                      <span className="text-xs text-muted">
                        {item.zone} · {item.category} · by {item.reportedBy?.name || 'User'}
                      </span>
                    </div>
                  </div>
                  <div className="row-xs row-wrap">
                    {item.status !== 'open' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          adminApi
                            .updateItemStatus(item._id, 'open')
                            .then(() => {
                              queryClient.invalidateQueries({ queryKey: ['admin-items'] });
                              queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                              toast.success('Report reopened.');
                            })
                        }
                      >
                        Reopen
                      </Button>
                    )}
                    {!['returned', 'closed'].includes(item.status) && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          adminApi
                            .updateItemStatus(item._id, 'returned')
                            .then(() => {
                              queryClient.invalidateQueries({ queryKey: ['admin-items'] });
                              queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                              toast.success('Marked returned.');
                            })
                        }
                      >
                        Mark returned
                      </Button>
                    )}
                    {item.status !== 'removed' && (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() =>
                          adminApi
                            .updateItemStatus(item._id, 'removed')
                            .then(() => {
                              queryClient.invalidateQueries({ queryKey: ['admin-items'] });
                              queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                              toast.info('Report hidden.');
                            })
                        }
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <Pagination
            page={itemsPage}
            totalPages={Math.max(1, Math.ceil((allItemsData?.total || 0) / 20))}
            onPageChange={p => {
              setItemsPage(p);
              setSelectedItemIds([]);
            }}
          />
        </div>
      )}

      {tab === 'broadcast' && (
        <Card style={{ maxWidth: 560 }}>
          <form className="stack-md" onSubmit={sendBroadcast}>
            <div className="row-xs">
              <Megaphone size={18} color="var(--brand)" />
              <h3 style={{ margin: 0 }}>Campus-wide announcement</h3>
            </div>
            <p className="text-sm text-muted">
              Send a real-time notification to all active students and staff (e.g. desk hours,
              unclaimed item clearance, or campus lost-and-found notices).
            </p>
            <Input
              label="Announcement title"
              placeholder="e.g. Security Desk Extended Hours This Week"
              value={broadcastTitle}
              onChange={e => setBroadcastTitle(e.target.value)}
              minLength={3}
              required
            />
            <Input
              label="Message"
              multiline
              rows={3}
              placeholder="Share clear details for students and staff…"
              value={broadcastBody}
              onChange={e => setBroadcastBody(e.target.value)}
              minLength={5}
              required
            />
            <div>
              <Button type="submit" loading={broadcastBusy}>
                Send to all active users
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'moderation' && (
        <div className="stack-sm">
          {(flagsData?.data || []).length === 0 && (
            <Card>
              <p className="text-sm text-muted">No open abuse reports.</p>
            </Card>
          )}
          {(flagsData?.data || []).map(flag => (
            <Card key={flag._id} compact>
              <div className="row-between row-wrap" style={{ gap: 'var(--space-3)' }}>
                <div className="row-sm" style={{ flex: 1, minWidth: 240 }}>
                  {flag.item && (
                    <img
                      src={getItemThumb(flag.item)}
                      alt={flag.item.title}
                      onError={e => handleItemImageError(e, flag.item.category)}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 'var(--radius-sm)',
                        objectFit: 'cover',
                        flexShrink: 0
                      }}
                    />
                  )}
                  <div className="stack-xs">
                    <div className="row-xs row-wrap">
                      <strong>Reason: {flag.reason}</strong>
                      {flag.item && <Badge variant="neutral">{flag.item.status}</Badge>}
                    </div>
                    {flag.item && (
                      <Link to={`/app/items/${flag.item._id}`} className="link-inline text-sm">
                        {flag.item.title} ({flag.item.zone} · {flag.item.category})
                      </Link>
                    )}
                    <span className="text-xs text-muted">{flag.details || 'No extra details'}</span>
                    {flag.reporter?.email && (
                      <span className="text-xs text-subtle">
                        Flagged by {flag.reporter.name} ({flag.reporter.email})
                      </span>
                    )}
                  </div>
                </div>
                <div className="row-xs">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() =>
                      adminApi
                        .toggleItem(flag.targetId, 'hide')
                        .then(() => {
                          queryClient.invalidateQueries({ queryKey: ['admin-flags'] });
                          queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                        })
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
                        .then(() => {
                          queryClient.invalidateQueries({ queryKey: ['admin-flags'] });
                          queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
                        })
                    }
                  >
                    Restore
                  </Button>
                </div>
              </div>
            </Card>
          ))}
          <Pagination
            page={flagsPage}
            totalPages={Math.max(1, Math.ceil((flagsData?.total || 0) / 20))}
            onPageChange={setFlagsPage}
          />
        </div>
      )}

      {tab === 'users' && (
        <div className="stack-md">
          <Card compact>
            <Input
              placeholder="Search users by name or campus email…"
              value={userSearch}
              onChange={e => {
                setUserSearch(e.target.value);
                setUsersPage(1);
              }}
            />
          </Card>
          <div className="stack-sm">
            {(usersData?.data || []).map(u => (
              <Card key={u._id} compact>
                <div className="row-between row-wrap">
                  <div className="stack-xs">
                    <div className="row-sm row-wrap">
                      <strong>{u.name}</strong>
                      <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                        {u.status}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted">{u.email}</span>
                  </div>
                  <div className="row-sm row-wrap">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setInspectUserId(u._id)}
                    >
                      Inspect
                    </Button>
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
          <Pagination
            page={usersPage}
            totalPages={Math.max(1, Math.ceil((usersData?.total || 0) / 20))}
            onPageChange={setUsersPage}
          />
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
              <div className="stack-xs">
                {(zonesData?.data || []).map(z => (
                  <div key={z._id} className="admin-meta-row">
                    <div className="stack-xs" style={{ minWidth: 0 }}>
                      <strong className="text-sm">{z.name}</strong>
                      {z.neighbors?.length > 0 && (
                        <div className="row-xs row-wrap">
                          {z.neighbors.map(n => (
                            <Badge key={n} variant="neutral">
                              {n}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="row-xs">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEditMeta({
                            kind: 'zone',
                            doc: z,
                            name: z.name,
                            neighbors: z.neighbors || [],
                            order: z.order || 0
                          })
                        }
                      >
                        <Edit3 size={14} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={z.active !== false ? 'success' : 'secondary'}
                        onClick={async () => {
                          await adminApi.updateZone(z._id, { active: z.active === false });
                          await queryClient.invalidateQueries({ queryKey: ['admin-zones'] });
                          await queryClient.invalidateQueries({ queryKey: ['meta'] });
                          toast.success(`Zone ${z.active === false ? 'enabled' : 'disabled'}.`);
                        }}
                      >
                        {z.active !== false ? 'Active' : 'Disabled'}
                      </Button>
                    </div>
                  </div>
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
              <div className="stack-xs">
                {(catsData?.data || []).map(c => (
                  <div key={c._id} className="admin-meta-row">
                    <strong className="text-sm">{c.name}</strong>
                    <div className="row-xs">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setEditMeta({
                            kind: 'category',
                            doc: c,
                            name: c.name,
                            neighbors: [],
                            order: c.order || 0
                          })
                        }
                      >
                        <Edit3 size={14} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={c.active !== false ? 'success' : 'secondary'}
                        onClick={async () => {
                          await adminApi.updateCategory(c._id, { active: c.active === false });
                          await queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
                          await queryClient.invalidateQueries({ queryKey: ['meta'] });
                          toast.success(`Category ${c.active === false ? 'enabled' : 'disabled'}.`);
                        }}
                      >
                        {c.active !== false ? 'Active' : 'Disabled'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <div className="stack-md">
          <Card compact>
            <Select
              label="Filter by action"
              value={auditAction}
              onChange={e => {
                setAuditAction(e.target.value);
                setAuditPage(1);
              }}
              options={[
                { value: '', label: 'All actions' },
                { value: 'claim.approved', label: 'claim.approved' },
                { value: 'claim.handover_confirmed', label: 'claim.handover_confirmed' },
                { value: 'admin.user_updated', label: 'admin.user_updated' },
                { value: 'admin.item_hide', label: 'admin.item_hide' },
                { value: 'admin.item_restore', label: 'admin.item_restore' },
                { value: 'user.logout_all', label: 'user.logout_all' }
              ]}
            />
          </Card>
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
          <Pagination
            page={auditPage}
            totalPages={Math.max(1, Math.ceil((auditData?.total || 0) / 25))}
            onPageChange={setAuditPage}
          />
        </div>
      )}

      <Modal
        open={Boolean(editMeta)}
        onClose={() => setEditMeta(null)}
        title={`Edit ${editMeta?.kind === 'zone' ? 'Campus Zone' : 'Category'}`}
      >
        {editMeta && (
          <form className="stack-md" onSubmit={saveMetaEdit}>
            <Input
              label="Name"
              value={editMeta.name}
              onChange={e => setEditMeta(m => ({ ...m, name: e.target.value }))}
              required
            />
            {editMeta.kind === 'zone' && (
              <div className="stack-xs">
                <span className="text-xs text-muted" style={{ fontWeight: 600 }}>
                  Neighboring zones (click to toggle)
                </span>
                <div className="row-xs row-wrap">
                  {(zonesData?.data || [])
                    .filter(z => z._id !== editMeta.doc._id)
                    .map(z => {
                      const active = (editMeta.neighbors || []).includes(z.name);
                      return (
                        <button
                          key={z._id}
                          type="button"
                          className={`pill-chip ${active ? 'pill-chip--active' : ''}`}
                          onClick={() =>
                            setEditMeta(m => {
                              const curr = m.neighbors || [];
                              const next = curr.includes(z.name)
                                ? curr.filter(n => n !== z.name)
                                : [...curr, z.name];
                              return { ...m, neighbors: next };
                            })
                          }
                        >
                          {z.name}
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
            <Input
              label="Display order"
              type="number"
              value={editMeta.order}
              onChange={e => setEditMeta(m => ({ ...m, order: e.target.value }))}
            />
            <div className="row-between">
              <Button type="button" variant="secondary" onClick={() => setEditMeta(null)}>
                Cancel
              </Button>
              <Button type="submit">Save changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(inspectUserId)}
        onClose={() => setInspectUserId(null)}
        title={`User activity${inspectedData?.user ? ` — ${inspectedData.user.name}` : ''}`}
      >
        {loadingInspect ? (
          <Skeleton height={140} />
        ) : inspectedData ? (
          <div className="stack-md">
            <div className="stack-xs text-sm">
              <strong>{inspectedData.user.email}</strong>
              <span className="text-xs text-muted">
                Role: {inspectedData.user.role} · Status: {inspectedData.user.status}
              </span>
            </div>

            <div className="stack-xs">
              <span className="cmd-section-title">
                Reports ({inspectedData.items.length})
              </span>
              {inspectedData.items.length === 0 ? (
                <span className="text-xs text-muted">No reports posted.</span>
              ) : (
                <div className="stack-xs" style={{ maxHeight: 150, overflowY: 'auto' }}>
                  {inspectedData.items.map(it => (
                    <Link
                      key={it._id}
                      to={`/app/items/${it._id}`}
                      onClick={() => setInspectUserId(null)}
                      className="row-between text-xs"
                      style={{
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-2)'
                      }}
                    >
                      <span>
                        <strong>{it.title}</strong> · {it.zone}
                      </span>
                      <Badge variant="neutral">{it.status}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="stack-xs">
              <span className="cmd-section-title">
                Claims ({inspectedData.claims.length})
              </span>
              {inspectedData.claims.length === 0 ? (
                <span className="text-xs text-muted">No claims submitted.</span>
              ) : (
                <div className="stack-xs" style={{ maxHeight: 130, overflowY: 'auto' }}>
                  {inspectedData.claims.map(cl => (
                    <Link
                      key={cl._id}
                      to={`/app/claims/${cl._id}`}
                      onClick={() => setInspectUserId(null)}
                      className="row-between text-xs"
                      style={{
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-2)'
                      }}
                    >
                      <span>{cl.item?.title || 'Item'}</span>
                      <Badge variant="neutral">{cl.status}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="stack-xs">
              <span className="cmd-section-title">
                Flags filed ({inspectedData.flags.length})
              </span>
              {inspectedData.flags.length === 0 && (
                <span className="text-xs text-muted">No moderation flags filed.</span>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
