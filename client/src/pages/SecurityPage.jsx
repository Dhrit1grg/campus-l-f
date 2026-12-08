import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Shield } from 'lucide-react';
import { securityApi } from '../api/admin.js';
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
                  <div className="stack-xs">
                    <div className="row-sm">
                      <strong>{item.title}</strong>
                      <Badge variant={item.custody?.state === 'at_security_desk' ? 'success' : 'neutral'}>
                        {item.custody?.state === 'at_security_desk'
                          ? `In custody · ${item.custody.location}`
                          : 'With finder'}
                      </Badge>
                      {item.custody?.tagNumber && <Badge variant="primary">#{item.custody.tagNumber}</Badge>}
                    </div>
                    <span className="text-xs text-muted">
                      {item.category} · {item.zone} · Reported by {item.reportedBy?.name || 'User'}
                    </span>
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
            <h3>Approved claims awaiting handover ({claims.filter(c => c.status === 'approved').length})</h3>
            {claims
              .filter(c => c.status === 'approved')
              .map(claim => (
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
