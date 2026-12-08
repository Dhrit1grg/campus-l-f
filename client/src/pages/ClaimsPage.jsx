import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { FileCheck2 } from 'lucide-react';
import { claimsApi } from '../api/claims.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, EmptyState, Skeleton, Tabs } from '../components/ui/index.js';

const STATUS_BADGE = {
  pending: 'warning',
  proof_submitted: 'primary',
  approved: 'success',
  handed_over: 'success',
  rejected: 'danger',
  cancelled: 'neutral'
};

export default function ClaimsPage() {
  const [role, setRole] = useState('claimant');

  const { data, isLoading } = useQuery({
    queryKey: ['claims', role],
    queryFn: () => claimsApi.list(role)
  });

  const claims = data?.data || [];

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CLAIMS & HANDOVERS"
        title="Claims"
        description="Track your ownership claims and review incoming claims on items you found."
      />

      <Tabs
        tabs={[
          { key: 'claimant', label: 'I claimed' },
          { key: 'owner', label: 'Claims on my items' }
        ]}
        activeKey={role}
        onChange={setRole}
      />

      {isLoading && (
        <div className="stack-md">
          {[1, 2, 3].map(n => (
            <Card key={n}>
              <Skeleton height={80} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && claims.length === 0 && (
        <EmptyState
          icon={<FileCheck2 size={22} />}
          title={role === 'claimant' ? 'No claims submitted yet' : 'No claims on your items yet'}
          description="When someone claims a found item, proof review and chat happen here."
          action={
            <Link to="/app/browse">
              <Button variant="secondary">Browse found items</Button>
            </Link>
          }
        />
      )}

      {!isLoading && claims.length > 0 && (
        <div className="stack-sm">
          {claims.map(claim => (
            <Link key={claim._id} to={`/app/claims/${claim._id}`}>
              <Card compact interactive>
                <div className="row-between row-wrap">
                  <div className="stack-xs">
                    <div className="row-sm">
                      <strong>{claim.item?.title || 'Item'}</strong>
                      <Badge variant={STATUS_BADGE[claim.status] || 'neutral'}>
                        {claim.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted">
                      Claimant: {claim.claimant?.name || 'Student'} ·{' '}
                      {formatDistanceToNow(new Date(claim.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <Button variant="secondary" size="sm">
                    Open claim
                  </Button>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
