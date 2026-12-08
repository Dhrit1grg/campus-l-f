import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, KeyRound, Package, Shield } from 'lucide-react';
import { securityApi } from '../api/admin.js';
import { getItemThumb } from '../utils/itemImages.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, Input, Modal, Skeleton } from '../components/ui/index.js';

export default function SecurityPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [receiveTarget, setReceiveTarget] = useState(null);
  const [location, setLocation] = useState('Main Desk Shelf A');
  const [tagNumber, setTagNumber] = useState('');
  const [codes, setCodes] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['security-queue', search],
    queryFn: () => securityApi.queue(search)
  });

  const items = data?.items || [];
  const claims = data?.claims || [];
  const inCustodyCount = items.filter(i => i.custody?.state === 'at_security_desk').length;
  const approvedClaims = claims.filter(c => c.status === 'approved');

  async function handleReceive(e) {
    e.preventDefault();
    try {
      await securityApi.receiveItem(receiveTarget._id, { location, tagNumber });
      toast.success('Item logged into security desk custody.');
      setReceiveTarget(null);
      setTagNumber('');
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

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="SECURITY DESK"
        title="Custody & Handover Queue"
        description="Log found items into custody, verify claims, and confirm 6-digit handover codes."
        actions={
          <a href="/api/security/log.csv" download="security-log.csv">
            <Button variant="secondary" size="sm">
              <Download size={16} /> Export CSV
            </Button>
          </a>
        }
      />

      <div className="grid-responsive">
        {[
          { label: 'Items in custody', value: inCustodyCount, icon: Shield, bg: 'var(--found-tint)' },
          { label: 'Awaiting handover', value: approvedClaims.length, icon: KeyRound, bg: 'var(--brand-tint)' },
          { label: 'Total active queue', value: items.length, icon: Package, bg: 'var(--surface-2)' }
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} compact>
              <div className="row-md">
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: stat.bg,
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
          );
        })}
      </div>

      <Card compact>
        <Input
          placeholder="Search by item title, tag number, or campus zone…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </Card>

      {isLoading ? (
        <Skeleton height={180} />
      ) : (
        <div className="stack-lg">
          <section className="stack-sm">
            <h3>Active items ({items.length})</h3>
            {items.map(item => (
              <Card key={item._id} compact>
                <div className="row-between row-wrap">
                  <div className="row-md" style={{ flex: 1, minWidth: 220 }}>
                    <img
                      src={getItemThumb(item)}
                      alt={item.title}
                      style={{
                        width: 60,
                        height: 54,
                        borderRadius: 8,
                        objectFit: 'cover',
                        border: '1px solid var(--border)',
                        flexShrink: 0
                      }}
                    />
                    <div className="stack-xs">
                      <div className="row-sm row-wrap">
                        <strong>{item.title}</strong>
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
                      </div>
                      <span className="text-xs text-muted">
                        {item.category} · {item.zone} · Reported by {item.reportedBy?.name || 'User'}
                      </span>
                    </div>
                  </div>
                  {item.custody?.state !== 'at_security_desk' && (
                    <Button size="sm" variant="secondary" onClick={() => setReceiveTarget(item)}>
                      <Shield size={14} /> Receive at desk
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </section>

          <section className="stack-sm">
            <h3>Approved claims awaiting handover ({approvedClaims.length})</h3>
            {approvedClaims.length === 0 && (
              <Card compact>
                <div className="row-sm text-sm text-muted">
                  <CheckCircle2 size={16} color="var(--found)" />
                  <span>No approved claims waiting for pickup right now.</span>
                </div>
              </Card>
            )}
            {approvedClaims.map(claim => (
              <Card key={claim._id} compact>
                <div className="row-between row-wrap">
                  <div className="stack-xs">
                    <strong>{claim.item?.title}</strong>
                    <span className="text-xs text-muted">Claimant: {claim.claimant?.name}</span>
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
            ))}
          </section>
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
          <Button type="submit">Log custody</Button>
        </form>
      </Modal>
    </div>
  );
}
