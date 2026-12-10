import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Bookmark, CheckCircle2, Edit3, Flag, MapPin, MessageSquare, Printer, Share2, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import { authApi } from '../api/auth.js';
import { itemsApi } from '../api/items.js';
import { matchesApi } from '../api/matches.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getItemPhotos, handleItemImageError } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { ClaimDialog } from '../components/claims/ClaimDialog.jsx';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Select,
  Skeleton
} from '../components/ui/index.js';
import { QrCode } from '../components/ui/QrCode.jsx';

export default function ItemDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [lightboxUrl, setLightboxUrl] = useState('');
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState('spam');
  const [flagDetails, setFlagDetails] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ title: '', description: '', brand: '', exactLocationNote: '' });
  const [claimOpen, setClaimOpen] = useState(false);
  const [flyerOpen, setFlyerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['item', id],
    queryFn: () => itemsApi.get(id)
  });

  const { data: similarData } = useQuery({
    queryKey: ['item-similar', id],
    queryFn: () => itemsApi.similar(id),
    enabled: Boolean(data?.item)
  });

  const item = data?.item;
  const myClaim = data?.myClaim;
  const itemClaims = data?.itemClaims || [];
  const similar = similarData?.data || [];
  const isOwnerPreview =
    Boolean(item) && String(item.reportedBy?._id || item.reportedBy) === String(user?.id);

  const { data: myMatchesData } = useQuery({
    queryKey: ['my-matches-for-item', id],
    queryFn: () => matchesApi.mine(),
    enabled: isOwnerPreview
  });

  const { data: savedData } = useQuery({
    queryKey: ['saved-items'],
    queryFn: authApi.savedItems
  });

  const isSaved = (savedData?.savedIds || []).includes(String(id));

  async function handleToggleSave() {
    try {
      const res = await authApi.toggleSavedItem(id);
      await queryClient.invalidateQueries({ queryKey: ['saved-items'] });
      toast.info(res.saved ? 'Saved to your watchlist.' : 'Removed from saved items.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  const itemMatches = (myMatchesData?.data || []).filter(m => {
    const lostId = String(m.lostItem?._id || m.lostItem || '');
    const foundId = String(m.foundItem?._id || m.foundItem || '');
    return lostId === String(id) || foundId === String(id);
  });

  if (isLoading) {
    return (
      <div className="stack-lg">
        <Skeleton height={36} width="50%" />
        <div
          style={{
            display: 'grid',
            gap: 'var(--space-6)',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))'
          }}
        >
          <Skeleton height={280} />
          <Skeleton height={220} />
        </div>
      </div>
    );
  }

  if (isError || !item) {
    return (
      <Card>
        <div className="stack-sm">
          <h2>Report not found</h2>
          <p className="text-sm text-muted">{error?.message || 'It may have been removed.'}</p>
          <Link to="/app/browse">
            <Button variant="secondary">Back to browse</Button>
          </Link>
        </div>
      </Card>
    );
  }

  const isOwner = String(item.reportedBy?._id || item.reportedBy) === String(user?.id);
  const isStaff = ['security', 'admin'].includes(user?.role);
  const photos = getItemPhotos(item);

  async function handleAction(fn, msg) {
    setBusy(true);
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['item', id] });
      toast.success(msg);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);
    try {
      await itemsApi.remove(item._id);
      toast.success('Report removed.');
      navigate('/app/my-reports');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setDeleteOpen(false);
    }
  }

  async function handleFlag(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await itemsApi.flag(item._id, { reason: flagReason, details: flagDetails });
      toast.success('Report flagged for moderation.');
      setFlagOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function openEditModal() {
    setEditForm({
      title: item.title || '',
      description: item.description || '',
      brand: item.brand || '',
      exactLocationNote: item.exactLocationNote || ''
    });
    setEditOpen(true);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await itemsApi.update(item._id, editForm);
      await queryClient.invalidateQueries({ queryKey: ['item', id] });
      toast.success('Report updated.');
      setEditOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleShare() {
    const summary = `${item.type.toUpperCase()}: ${item.title} (${item.zone}) — ${window.location.href}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    toast.info('Share summary & link copied to clipboard.');
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow={`${item.type.toUpperCase()} REPORT`}
        title={item.title}
        description={`${item.category} · ${item.color}${item.brand ? ` · ${item.brand}` : ''}`}
        actions={
          <div className="row-sm">
            <Button variant={isSaved ? 'primary' : 'secondary'} size="sm" onClick={handleToggleSave}>
              <Bookmark size={16} /> {isSaved ? 'Saved' : 'Save'}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setFlyerOpen(true)}>
              <Printer size={16} /> Flyer
            </Button>
            <Button variant="secondary" size="sm" onClick={handleShare}>
              <Share2 size={16} /> Share
            </Button>
            {!isOwner && (
              <Button variant="ghost" size="sm" onClick={() => setFlagOpen(true)}>
                <Flag size={16} /> Report
              </Button>
            )}
          </div>
        }
      />

      <div
        style={{
          display: 'grid',
          gap: 'var(--space-6)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))'
        }}
      >
        <Card>
          <div className="stack-md">
            <div className="row-sm">
              <Badge variant={item.type}>{item.type.toUpperCase()}</Badge>
              <Badge variant="info">{item.status}</Badge>
              <span className="text-xs text-subtle">{item.viewCount || 0} views</span>
            </div>

            {photos.length > 0 && (
              <div className="row-sm row-wrap">
                {photos.map((p, idx) => (
                  <button
                    key={p.url + idx}
                    type="button"
                    onClick={() => setLightboxUrl(p.url)}
                    style={{
                      padding: 0,
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      width: 140,
                      height: 110
                    }}
                  >
                    <img
                      src={p.thumbUrl || p.url}
                      alt={`${item.title} photo ${idx + 1}`}
                      onError={e => handleItemImageError(e, item.category)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                ))}
              </div>
            )}

            <p>{item.description}</p>

            <div className="stack-xs text-sm text-muted">
              <span className="row-xs">
                <MapPin size={15} /> {item.zone}
                {item.exactLocationNote ? ` — ${item.exactLocationNote}` : ''}
              </span>
              <span>
                Date window: {format(new Date(item.dateFrom), 'PP')} –{' '}
                {format(new Date(item.dateTo), 'PP')}
              </span>
              <span>Preferred handover: {item.contactPreference}</span>
              <span>Reported by: {item.reportedBy?.name || 'Student'}</span>
            </div>

            {item.privateDetails && (
              <div
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-primary-soft)'
                }}
              >
                <div className="row-xs text-xs" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                  <ShieldAlert size={14} /> PRIVATE IDENTIFYING DETAIL (ONLY YOU & SECURITY)
                </div>
                <p className="text-sm" style={{ marginTop: 4 }}>
                  {item.privateDetails}
                </p>
              </div>
            )}

            <div className="row-sm row-wrap">
              {!isOwner && myClaim && (
                <Link to={`/app/claims/${myClaim._id}`}>
                  <Button variant="accent">
                    <MessageSquare size={16} /> Open your claim chat
                  </Button>
                </Link>
              )}
              {!isOwner && !myClaim && item.type === 'found' && ['open', 'claimed'].includes(item.status) && (
                <Button onClick={() => setClaimOpen(true)}>Claim this item</Button>
              )}
              {!isOwner && item.type === 'lost' && item.status === 'open' && (
                <Link
                  to={`/app/report?type=found&category=${encodeURIComponent(item.category)}&zone=${encodeURIComponent(item.zone)}`}
                >
                  <Button variant="accent">I found this item</Button>
                </Link>
              )}
              {(isOwner || isStaff) &&
                itemClaims.map(c => (
                  <Link key={c._id} to={`/app/claims/${c._id}`}>
                    <Button variant="accent">
                      <MessageSquare size={16} /> Chat with {c.claimant?.name || 'claimant'}
                    </Button>
                  </Link>
                ))}
              {isOwner && item.status === 'verified' && (
                <Button
                  loading={busy}
                  onClick={() =>
                    handleAction(() => itemsApi.close(item._id), 'Report marked returned & closed.')
                  }
                >
                  Confirm returned & close
                </Button>
              )}
              {isOwner && item.status === 'open' && (
                <>
                  <Button
                    variant="secondary"
                    loading={busy}
                    onClick={() =>
                      handleAction(() => itemsApi.close(item._id), 'Report marked returned & closed.')
                    }
                  >
                    <CheckCircle2 size={16} /> Mark returned
                  </Button>
                  <Button variant="secondary" onClick={openEditModal}>
                    <Edit3 size={16} /> Edit
                  </Button>
                  <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                    <Trash2 size={16} /> Delete
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>

        <Card>
          <div className="stack-md">
            <h3>Status timeline</h3>
            <ul className="stack-sm text-sm" style={{ paddingLeft: 18, margin: 0 }}>
              <li>Reported on {format(new Date(item.createdAt), 'PPp')}</li>
              {item.claimedAt && <li>Claimed on {format(new Date(item.claimedAt), 'PPp')}</li>}
              {item.verifiedAt && <li>Verified on {format(new Date(item.verifiedAt), 'PPp')}</li>}
              {item.closedAt && <li>Closed on {format(new Date(item.closedAt), 'PPp')}</li>}
            </ul>
          </div>
        </Card>
      </div>

      {isOwner && itemMatches.length > 0 && (
        <section className="stack-md">
          <div className="row-between">
            <div className="row-xs">
              <Sparkles size={18} color="var(--brand)" strokeWidth={1.75} />
              <h2>Possible matches for your report</h2>
            </div>
            <Link to="/app/matches">
              <Button variant="ghost" size="sm">Open Smart Picker</Button>
            </Link>
          </div>
          <div className="grid-responsive">
            {itemMatches.slice(0, 3).map(m => {
              const target =
                String(m.lostItem?._id || m.lostItem) === String(item._id)
                  ? m.foundItem
                  : m.lostItem;
              if (!target?._id) return null;
              return <ItemCard key={m._id} item={target} matchScore={m.score} />;
            })}
          </div>
        </section>
      )}

      {similar.length > 0 && (
        <section className="stack-md">
          <h2>Similar {item.type} items</h2>
          <div className="grid-responsive">
            {similar.slice(0, 3).map(s => (
              <ItemCard key={s._id} item={s} />
            ))}
          </div>
        </section>
      )}

      <Modal open={Boolean(lightboxUrl)} onClose={() => setLightboxUrl('')} title={item.title}>
        {lightboxUrl && (
          <img src={lightboxUrl} alt={item.title} style={{ width: '100%', borderRadius: 8 }} />
        )}
      </Modal>

      <Modal open={flyerOpen} onClose={() => setFlyerOpen(false)} title="Printable campus flyer">
        <div
          className="stack-md"
          style={{
            padding: 'var(--space-5)',
            border: '2px solid var(--ink)',
            borderRadius: 'var(--radius-md)',
            background: '#fff',
            color: '#1C1B18'
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              background: item.type === 'lost' ? '#C2492F' : '#1E7A57',
              color: '#fff',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '1.1rem',
              letterSpacing: '0.08em',
              textAlign: 'center',
              borderRadius: 6
            }}
          >
            {item.type === 'lost' ? 'LOST ITEM ON CAMPUS' : 'FOUND ITEM ON CAMPUS'}
          </div>
          {(photos[0]?.url || photos[0]?.thumbUrl) && (
            <img
              src={photos[0]?.url || photos[0]?.thumbUrl}
              alt={item.title}
              style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 8 }}
            />
          )}
          <div className="stack-xs">
            <h2 style={{ margin: 0, color: '#1C1B18' }}>{item.title}</h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#4A463E' }}>
              <strong>Zone:</strong> {item.zone} · <strong>Category:</strong> {item.category} ·{' '}
              <strong>Color:</strong> {item.color}
            </p>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#1C1B18' }}>{item.description}</p>
          </div>
          <div
            className="row-between"
            style={{
              padding: '8px 10px',
              background: '#FAF8F4',
              border: '1px solid #E2DDD2',
              borderRadius: 6,
              gap: 'var(--space-3)'
            }}
          >
            <div style={{ fontSize: '0.78rem', wordBreak: 'break-all', flex: 1 }}>
              <strong>Scan to view or claim:</strong>
              <div style={{ marginTop: 4 }}>{window.location.href}</div>
            </div>
            <QrCode value={window.location.href} size={84} alt="Flyer QR code" />
          </div>
          <div className="row-between">
            <Button variant="secondary" onClick={() => setFlyerOpen(false)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>
              <Printer size={16} /> Print / Save PDF
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={flagOpen}
        onClose={() => setFlagOpen(false)}
        title="Flag inappropriate report"
        footer={
          <>
            <Button variant="secondary" onClick={() => setFlagOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={handleFlag}>
              Submit flag
            </Button>
          </>
        }
      >
        <form className="stack-md" onSubmit={handleFlag}>
          <Select
            label="Reason"
            value={flagReason}
            onChange={e => setFlagReason(e.target.value)}
            options={[
              { value: 'spam', label: 'Spam or advertising' },
              { value: 'inappropriate', label: 'Inappropriate content' },
              { value: 'duplicate', label: 'Duplicate report' },
              { value: 'fake', label: 'Fake / misleading' },
              { value: 'other', label: 'Other' }
            ]}
          />
          <Input
            label="Details (optional)"
            multiline
            rows={3}
            value={flagDetails}
            onChange={e => setFlagDetails(e.target.value)}
          />
        </form>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this report?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={handleDelete}>
              Delete report
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          This removes “{item.title}” from active campus listings.
        </p>
      </Modal>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit report"
      >
        <form className="stack-md" onSubmit={handleSaveEdit}>
          <Input
            label="Title"
            maxLength={70}
            value={editForm.title}
            onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))}
            required
          />
          <Input
            label="Brand (optional)"
            maxLength={60}
            value={editForm.brand}
            onChange={e => setEditForm(p => ({ ...p, brand: e.target.value }))}
          />
          <Input
            label="Exact location note"
            maxLength={160}
            value={editForm.exactLocationNote}
            onChange={e => setEditForm(p => ({ ...p, exactLocationNote: e.target.value }))}
          />
          <Input
            label="Description"
            multiline
            rows={4}
            maxLength={700}
            value={editForm.description}
            onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))}
            required
          />
          <div className="row-between">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              Save changes
            </Button>
          </div>
        </form>
      </Modal>

      <ClaimDialog item={item} open={claimOpen} onClose={() => setClaimOpen(false)} />
    </div>
  );
}
