import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileCheck2, KeyRound, Layers, Package, Plus, Printer, QrCode as QrIcon, ScanLine, Shield, Trash2 } from 'lucide-react';
import { securityApi } from '../api/admin.js';
import { metaApi } from '../api/items.js';
import { getItemThumb, handleItemImageError } from '../utils/itemImages.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, EmptyState, InlineLoader, Input, Modal, Select, Skeleton, Tabs } from '../components/ui/index.js';
import { QrCode } from '../components/ui/QrCode.jsx';
import { QrScannerModal } from '../components/ui/QrScannerModal.jsx';

export default function SecurityPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('custody');
  const [search, setSearch] = useState('');
  const [custodyFilter, setCustodyFilter] = useState('all');
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [stickerTarget, setStickerTarget] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [location, setLocation] = useState('Main Desk Shelf A');
  const [tagNumber, setTagNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchZone, setBatchZone] = useState('Academic Block');
  const [batchLocation, setBatchLocation] = useState('Main Desk Sweep Bin');
  const [batchRows, setBatchRows] = useState([
    { title: '', category: 'Electronics', color: 'Black', tagNumber: '' },
    { title: '', category: 'Books', color: 'Blue', tagNumber: '' }
  ]);
  const [walkIn, setWalkIn] = useState({
    title: '',
    category: 'Electronics',
    color: 'Black',
    zone: 'Main Gate',
    description: '',
    location: 'Main Desk Shelf A',
    tagNumber: ''
  });
  const [codes, setCodes] = useState({});

  const { data: meta } = useQuery({ queryKey: ['meta'], queryFn: metaApi.get });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['security-queue', search],
    queryFn: () => securityApi.queue(search),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true
  });

  const allItems = data?.items || [];
  const items = allItems.filter(i => {
    if (custodyFilter === 'custody') return i.custody?.state === 'at_security_desk';
    if (custodyFilter === 'finder') return i.custody?.state !== 'at_security_desk';
    if (custodyFilter === 'aging') {
      if (i.custody?.state !== 'at_security_desk' || !i.custody?.receivedAt) return false;
      return Math.floor((Date.now() - new Date(i.custody.receivedAt).getTime()) / 86400000) >= 14;
    }
    return true;
  });
  const claims = data?.claims || [];
  const inCustodyCount = allItems.filter(i => i.custody?.state === 'at_security_desk').length;
  const withFinderCount = allItems.length - inCustodyCount;
  const pendingReviewClaims = [...claims]
    .filter(c => ['pending', 'proof_submitted'].includes(c.status))
    .sort((a, b) => Number(Boolean(b.escalated)) - Number(Boolean(a.escalated)));
  const approvedClaims = claims.filter(c => c.status === 'approved');

  async function handleReceive(e) {
    e.preventDefault();
    try {
      if (receiveTarget.custody?.state === 'at_security_desk') {
        await securityApi.updateCustody(receiveTarget._id, { location, tagNumber, notes });
        toast.success('Custody details updated.');
      } else {
        await securityApi.receiveItem(receiveTarget._id, { location, tagNumber, notes });
        toast.success('Item logged into security desk custody.');
      }
      setReceiveTarget(null);
      setTagNumber('');
      setNotes('');
      await queryClient.invalidateQueries({ queryKey: ['security-queue'] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleWalkIn(e) {
    e.preventDefault();
    try {
      await securityApi.logWalkIn(walkIn);
      toast.success('Walk-in found item logged and matched.');
      setWalkInOpen(false);
      setWalkIn(w => ({ ...w, title: '', description: '', tagNumber: '' }));
      await queryClient.invalidateQueries({ queryKey: ['security-queue'] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleHandover(claimId) {
    try {
      await securityApi.handover(claimId, codes[claimId] || '');
      toast.success('Handover confirmed!');
      await queryClient.invalidateQueries({ queryKey: ['security-queue'] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleBatchSubmit(e) {
    e.preventDefault();
    const validRows = batchRows.filter(r => r.title.trim());
    if (validRows.length === 0) {
      toast.warning('Enter at least one item title.');
      return;
    }
    try {
      const res = await securityApi.logWalkInBatch({
        zone: batchZone,
        location: batchLocation,
        items: validRows
      });
      toast.success(`Logged ${res.count} sweep item(s) into custody.`);
      setBatchOpen(false);
      setBatchRows([{ title: '', category: 'Electronics', color: 'Black', tagNumber: '' }]);
      await queryClient.invalidateQueries({ queryKey: ['security-queue'] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="SECURITY DESK"
        title="Custody & Handover Queue"
        description="Log found items into custody, verify claims, and confirm 6-digit handover codes."
        actions={
          <div className="row-sm row-wrap">
            {isFetching && !isLoading && <InlineLoader label="Syncing…" />}
            <Button variant="secondary" size="sm" onClick={() => setScannerOpen(true)}>
              <ScanLine size={16} /> Scan QR
            </Button>
            <Button variant="accent" size="sm" onClick={() => setWalkInOpen(true)}>
              <Plus size={16} /> Log walk-in
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setBatchOpen(true)}>
              <Layers size={16} /> Room sweep batch
            </Button>
            <a href="/api/security/log.csv" download="security-log.csv">
              <Button variant="secondary" size="sm">
                <Download size={16} /> Export CSV
              </Button>
            </a>
          </div>
        }
      />

      <div className="grid-responsive grid-responsive-4">
        {[
          {
            label: 'In custody',
            value: inCustodyCount,
            icon: Shield,
            bg: 'var(--found-tint)',
            fg: 'var(--found)',
            onClick: () => {
              setTab('custody');
              setCustodyFilter('custody');
            }
          },
          {
            label: 'With finder',
            value: withFinderCount,
            icon: Package,
            bg: 'var(--surface-2)',
            fg: 'var(--text)',
            onClick: () => {
              setTab('custody');
              setCustodyFilter('finder');
            }
          },
          {
            label: 'Pending verification',
            value: pendingReviewClaims.length,
            icon: FileCheck2,
            bg: 'var(--warning-tint)',
            fg: 'var(--warning)',
            onClick: () => setTab('verification')
          },
          {
            label: 'Ready for handover',
            value: approvedClaims.length,
            icon: KeyRound,
            bg: 'var(--brand-tint)',
            fg: 'var(--brand)',
            onClick: () => setTab('handover')
          }
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={stat.onClick}
              style={{ all: 'unset', cursor: 'pointer', display: 'block' }}
            >
              <Card compact interactive>
                <div className="row-md">
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: stat.bg,
                      color: stat.fg,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0
                    }}
                  >
                    <Icon size={18} strokeWidth={1.75} />
                  </span>
                  <div className="stack-xs">
                    <span className="text-xs text-muted">{stat.label}</span>
                    <strong className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
                      {stat.value}
                    </strong>
                  </div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <Tabs
        tabs={[
          { key: 'custody', label: `Custody & intake (${allItems.length})` },
          { key: 'verification', label: `Verification queue (${pendingReviewClaims.length})` },
          { key: 'handover', label: `Handover desk (${approvedClaims.length})` }
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'custody' && (
        <Card compact>
          <div className="row-sm row-wrap">
            <div style={{ flex: 1, minWidth: 220 }}>
              <Input
                placeholder="Search by item title, tag number, or campus zone…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="row-xs row-wrap">
              {[
                { key: 'all', label: `All (${allItems.length})` },
                { key: 'custody', label: `In custody (${inCustodyCount})` },
                { key: 'finder', label: `With finder (${withFinderCount})` },
                { key: 'aging', label: 'Aging 14d+' }
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  className={`pill-chip ${custodyFilter === opt.key ? 'pill-chip--active' : ''}`}
                  onClick={() => setCustodyFilter(opt.key)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="grid-responsive">
          {[1, 2, 3, 4].map(n => (
            <Skeleton key={n} height={130} />
          ))}
        </div>
      ) : (
        <div className="stack-lg">
          {tab === 'custody' && (
            <section className="stack-sm">
              {items.length === 0 ? (
                <EmptyState
                  icon={<Package size={22} />}
                  title="No items match this view"
                  description="Try clearing your search or switching custody filters."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSearch('');
                        setCustodyFilter('all');
                      }}
                    >
                      Show all items
                    </Button>
                  }
                />
              ) : (
                <div className="grid-responsive">
                  {items.map(item => (
                    <Card key={item._id} compact>
                      <div
                        className="stack-sm"
                        style={{ height: '100%', justifyContent: 'space-between' }}
                      >
                        <div className="row-md" style={{ alignItems: 'flex-start' }}>
                          <img
                            src={getItemThumb(item)}
                            alt={item.title}
                            onError={e => handleItemImageError(e, item.category)}
                            style={{
                              width: 68,
                              height: 64,
                              borderRadius: 8,
                              objectFit: 'cover',
                              border: '1px solid var(--border)',
                              flexShrink: 0
                            }}
                          />
                          <div className="stack-xs" style={{ minWidth: 0, flex: 1 }}>
                            <Link to={`/app/items/${item._id}`} className="link-inline">
                              <strong style={{ fontFamily: 'var(--font-display)' }}>
                                {item.title}
                              </strong>
                            </Link>
                            <div className="row-xs row-wrap">
                              <Badge
                                variant={
                                  item.custody?.state === 'at_security_desk' ? 'success' : 'neutral'
                                }
                              >
                                {item.custody?.state === 'at_security_desk'
                                  ? `In custody · ${item.custody.location}`
                                  : 'With finder'}
                              </Badge>
                              {item.custody?.tagNumber && (
                                <Badge variant="primary" className="font-mono">
                                  #{item.custody.tagNumber}
                                </Badge>
                              )}
                              {item.custody?.state === 'at_security_desk' &&
                                item.custody?.receivedAt &&
                                (() => {
                                  const days = Math.floor(
                                    (Date.now() - new Date(item.custody.receivedAt).getTime()) / 86400000
                                  );
                                  if (days < 14) return null;
                                  return (
                                    <Badge variant={days >= 30 ? 'danger' : 'warning'}>
                                      {days}d in custody
                                    </Badge>
                                  );
                                })()}
                            </div>
                            <span className="text-xs text-muted">
                              {item.category} · {item.zone} · {item.reportedBy?.name || 'User'}
                            </span>
                            {item.custody?.notes && (
                              <span className="text-xs text-muted">
                                Shift note: <strong>{item.custody.notes}</strong>
                              </span>
                            )}
                          </div>
                        </div>

                        <div
                          className="row-between row-wrap"
                          style={{ paddingTop: 'var(--space-2)', borderTop: '1px solid var(--border)' }}
                        >
                          <Link to={`/app/items/${item._id}`} className="inline-link text-xs">
                            View report →
                          </Link>
                          {item.custody?.state !== 'at_security_desk' ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setLocation('Main Desk Shelf A');
                                setTagNumber('');
                                setNotes('');
                                setReceiveTarget(item);
                              }}
                            >
                              <Shield size={14} /> Receive at desk
                            </Button>
                          ) : (
                            <div className="row-xs">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => setStickerTarget(item)}
                              >
                                <QrIcon size={14} /> QR sticker
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setLocation(item.custody?.location || 'Main Desk Shelf A');
                                  setTagNumber(item.custody?.tagNumber || '');
                                  setNotes(item.custody?.notes || '');
                                  setReceiveTarget(item);
                                }}
                              >
                                Edit
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          )}

          {tab === 'verification' && (
            <section className="stack-sm">
              {pendingReviewClaims.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 size={22} />}
                  title="Verification queue is clear"
                  description="No pending claims or escalated disputes need review right now."
                />
              ) : (
                pendingReviewClaims.map(claim => (
                  <Card key={claim._id} compact>
                    <div className="row-between row-wrap">
                      <div className="stack-xs">
                        <div className="row-xs row-wrap">
                          <strong style={{ fontFamily: 'var(--font-display)' }}>
                            {claim.item?.title || 'Item'}
                          </strong>
                          <Badge variant={claim.status === 'proof_submitted' ? 'primary' : 'warning'}>
                            {claim.status.replace('_', ' ')}
                          </Badge>
                          {claim.escalated && <Badge variant="danger">Escalated</Badge>}
                        </div>
                        <span className="text-xs text-muted">
                          Claimant: {claim.claimant?.name} · Zone: {claim.item?.zone || 'Campus'}
                        </span>
                      </div>
                      <Link to={`/app/claims/${claim._id}`}>
                        <Button size="sm" variant="secondary">
                          Open claim chat
                        </Button>
                      </Link>
                    </div>
                  </Card>
                ))
              )}
            </section>
          )}

          {tab === 'handover' && (
            <section className="stack-sm">
              {approvedClaims.length === 0 ? (
                <EmptyState
                  icon={<CheckCircle2 size={22} />}
                  title="No approved claims waiting"
                  description="Approved claims will appear here for 6-digit handover code verification."
                />
              ) : (
                approvedClaims.map(claim => (
                  <Card key={claim._id} compact>
                    <div className="row-between row-wrap">
                      <div className="stack-xs">
                        <div className="row-xs row-wrap">
                          <strong style={{ fontFamily: 'var(--font-display)' }}>
                            {claim.item?.title || 'Item'}
                          </strong>
                          <Badge variant="success">Approved</Badge>
                          {claim.escalated && <Badge variant="danger">Escalated</Badge>}
                        </div>
                        <span className="text-xs text-muted">
                          Claimant: {claim.claimant?.name} ·{' '}
                          {claim.item?.custody?.location
                            ? `Shelf: ${claim.item.custody.location}`
                            : 'With finder'}
                        </span>
                      </div>
                      <div className="row-sm">
                        <Input
                          placeholder="6-digit code"
                          maxLength={6}
                          value={codes[claim._id] || ''}
                          onChange={e => setCodes(p => ({ ...p, [claim._id]: e.target.value }))}
                        />
                        <Button size="sm" onClick={() => handleHandover(claim._id)}>
                          Confirm handover
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </section>
          )}
        </div>
      )}

      <Modal
        open={Boolean(receiveTarget)}
        onClose={() => setReceiveTarget(null)}
        title={`Receive “${receiveTarget?.title}”`}
      >
        <form className="stack-md" onSubmit={handleReceive}>
          <Input
            label="Shelf / custody location"
            value={location}
            onChange={e => setLocation(e.target.value)}
            required
          />
          <Input
            label="Tag number (optional)"
            placeholder="e.g. SEC-104"
            value={tagNumber}
            onChange={e => setTagNumber(e.target.value)}
          />
          <Input
            label="Internal shift note (optional)"
            multiline
            rows={2}
            placeholder="e.g. Kept in locked drawer 2; charger missing"
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />
          <Button type="submit">Log custody</Button>
        </form>
      </Modal>
      <Modal
        open={walkInOpen}
        onClose={() => setWalkInOpen(false)}
        title="Log walk-in found item"
      >
        <form className="stack-md" onSubmit={handleWalkIn}>
          <Input
            label="Item title"
            placeholder="e.g. Silver Casio Watch"
            value={walkIn.title}
            onChange={e => setWalkIn(w => ({ ...w, title: e.target.value }))}
            required
          />
          <div className="row-sm">
            <Select
              label="Category"
              value={walkIn.category}
              onChange={e => setWalkIn(w => ({ ...w, category: e.target.value }))}
              options={meta?.categories?.map(c => c.name) || ['Electronics', 'Bag', 'Keys', 'Other']}
            />
            <Select
              label="Color"
              value={walkIn.color}
              onChange={e => setWalkIn(w => ({ ...w, color: e.target.value }))}
              options={meta?.colors || ['Black', 'White', 'Silver', 'Blue']}
            />
          </div>
          <Select
            label="Found zone"
            value={walkIn.zone}
            onChange={e => setWalkIn(w => ({ ...w, zone: e.target.value }))}
            options={meta?.zones?.map(z => z.name) || ['Main Gate', 'Library', 'Cafeteria']}
          />
          <Input
            label="Description"
            multiline
            rows={2}
            placeholder="Condition, distinguishing marks, where it was handed in…"
            value={walkIn.description}
            onChange={e => setWalkIn(w => ({ ...w, description: e.target.value }))}
            required
          />
          <div className="row-sm">
            <Input
              label="Shelf / desk location"
              value={walkIn.location}
              onChange={e => setWalkIn(w => ({ ...w, location: e.target.value }))}
              required
            />
            <Input
              label="Tag number (optional)"
              placeholder="SEC-205"
              value={walkIn.tagNumber}
              onChange={e => setWalkIn(w => ({ ...w, tagNumber: e.target.value }))}
            />
          </div>
          <Button type="submit">Log item &amp; run matches</Button>
        </form>
      </Modal>
      <Modal
        open={batchOpen}
        onClose={() => setBatchOpen(false)}
        title="Room / Event Sweep Batch Intake"
      >
        <form className="stack-md" onSubmit={handleBatchSubmit}>
          <div className="row-sm">
            <Select
              label="Sweep campus zone"
              value={batchZone}
              onChange={e => setBatchZone(e.target.value)}
              options={meta?.zones?.map(z => z.name) || ['Academic Block', 'Library', 'Main Gate']}
            />
            <Input
              label="Custody bin / shelf"
              value={batchLocation}
              onChange={e => setBatchLocation(e.target.value)}
              required
            />
          </div>

          <div className="stack-sm" style={{ maxHeight: 280, overflowY: 'auto' }}>
            {batchRows.map((row, idx) => (
              <div
                key={idx}
                className="stack-xs"
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)'
                }}
              >
                <div className="row-between">
                  <strong className="text-xs">Item #{idx + 1}</strong>
                  {batchRows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setBatchRows(r => r.filter((_, i) => i !== idx))}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}
                      aria-label="Remove row"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
                <Input
                  placeholder="Item title (e.g. TI-84 Calculator)"
                  value={row.title}
                  onChange={e =>
                    setBatchRows(prev =>
                      prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r))
                    )
                  }
                />
                <div className="row-xs">
                  <Select
                    value={row.category}
                    onChange={e =>
                      setBatchRows(prev =>
                        prev.map((r, i) => (i === idx ? { ...r, category: e.target.value } : r))
                      )
                    }
                    options={meta?.categories?.map(c => c.name) || ['Electronics', 'Books', 'Other']}
                  />
                  <Select
                    value={row.color}
                    onChange={e =>
                      setBatchRows(prev =>
                        prev.map((r, i) => (i === idx ? { ...r, color: e.target.value } : r))
                      )
                    }
                    options={meta?.colors || ['Black', 'Blue', 'Silver']}
                  />
                  <Input
                    placeholder="Tag #"
                    value={row.tagNumber}
                    onChange={e =>
                      setBatchRows(prev =>
                        prev.map((r, i) => (i === idx ? { ...r, tagNumber: e.target.value } : r))
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="row-between">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                setBatchRows(r => [
                  ...r,
                  { title: '', category: 'Electronics', color: 'Black', tagNumber: '' }
                ])
              }
            >
              <Plus size={14} /> Add row
            </Button>
            <Button type="submit">Log batch into custody</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(stickerTarget)}
        onClose={() => setStickerTarget(null)}
        title="Printable Custody QR Tag"
      >
        {stickerTarget && (
          <div
            className="stack-md"
            style={{
              padding: 'var(--space-4)',
              border: '2px dashed var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              background: '#fff',
              color: '#1C1B18',
              alignItems: 'center',
              textAlign: 'center'
            }}
          >
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
              FINDLY CAMPUS · SECURITY CUSTODY
            </strong>
            <QrCode
              value={`${window.location.origin}/app/items/${stickerTarget._id}`}
              size={150}
              alt="Custody tag QR"
            />
            <div className="stack-xs">
              <strong>{stickerTarget.title}</strong>
              <span className="font-mono text-sm">
                {stickerTarget.custody?.tagNumber
                  ? `#${stickerTarget.custody.tagNumber}`
                  : 'NO TAG'}{' '}
                · {stickerTarget.custody?.location}
              </span>
              <span className="text-xs" style={{ color: '#4A463E' }}>
                {stickerTarget.zone} · {stickerTarget.category}
              </span>
            </div>
            <Button onClick={() => window.print()}>
              <Printer size={16} /> Print sticker
            </Button>
          </div>
        )}
      </Modal>
      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Handover or Custody QR"
        onScan={parsed => {
          if (parsed.type === 'handover' && parsed.claimId) {
            navigate(`/app/claims/${parsed.claimId}?handover=${encodeURIComponent(parsed.code)}`);
          } else if (parsed.type === 'item' && parsed.itemId) {
            navigate(`/app/items/${parsed.itemId}`);
          } else {
            toast.info('Scanned code did not match a Findly item or claim URL.');
          }
        }}
      />
    </div>
  );
}
