import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight, FileCheck2 } from 'lucide-react';
import { claimsApi } from '../api/claims.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getItemThumb } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Skeleton,
  Tabs
} from '../components/ui/index.js';

const STATUS_BADGE = {
  pending: 'warning',
  proof_submitted: 'primary',
  approved: 'success',
  handed_over: 'success',
  rejected: 'danger',
  cancelled: 'neutral'
};

export default function ClaimsPage() {
  const { user } = useAuth();
  const isStaff = ['security', 'admin'].includes(user?.role);
  const [role, setRole] = useState(isStaff ? 'all' : 'claimant');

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
        description="Review ownership proof, message finders or claimants, and complete handovers."
      />

      <Tabs
        tabs={[
          ...(isStaff ? [{ key: 'all', label: 'All campus claims' }] : []),
          { key: 'claimant', label: 'I claimed' },
          { key: 'owner', label: 'Claims on my items' }
        ]}
        activeKey={role}
        onChange={setRole}
      />

      {isLoading && (
        <div className="stack-md">
          {[1, 2, 3].map(n => (
            <Card key={n} compact>
              <Skeleton height={84} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && claims.length === 0 && (
        <EmptyState
          icon={<FileCheck2 size={22} />}
          title={role === 'claimant' ? 'No claims submitted yet' : 'No claims on your items yet'}
          description="When someone claims a found item, proof review and handover chat happen here."
          action={
            <Link to="/app/browse">
              <Button variant="secondary">Browse found items</Button>
            </Link>
          }
        />
      )}

      {!isLoading && claims.length > 0 && (
        <div className="stack-sm">
          {claims.map(claim => {
            const otherPerson =
              role === 'claimant'
                ? claim.item?.reportedBy?.name || 'Finder'
                : claim.claimant?.name || 'Claimant';
            return (
              <Link key={claim._id} to={`/app/claims/${claim._id}`}>
                <Card compact interactive>
                  <div className="row-between row-wrap">
                    <div className="row-md" style={{ flex: 1, minWidth: 220 }}>
                      <img
                        src={getItemThumb(claim.item)}
                        alt={claim.item?.title || 'Item'}
                        style={{
                          width: 72,
                          height: 60,
                          borderRadius: 'var(--radius-sm)',
                          objectFit: 'cover',
                          border: '1px solid var(--border)',
                          flexShrink: 0
                        }}
                      />
                      <div className="stack-xs" style={{ minWidth: 0, flex: 1 }}>
                        <div className="row-sm row-wrap">
                          <strong style={{ fontFamily: 'var(--font-display)' }}>
                            {claim.item?.title || 'Item'}
                          </strong>
                          <Badge variant={STATUS_BADGE[claim.status] || 'neutral'}>
                            {claim.status.replace('_', ' ')}
                          </Badge>
                        </div>
                        <div className="row-sm row-wrap text-xs text-muted">
                          <span className="row-xs">
                            <Avatar name={otherPerson} size="sm" />
                            <span>
                              {role === 'claimant' ? 'Finder' : 'Claimant'}: {otherPerson}
                            </span>
                          </span>
                          <span>· {claim.proofAnswers?.length || 0} proof answers</span>
                          <span>
                            · {formatDistanceToNow(new Date(claim.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button variant="secondary" size="sm">
                      Open <ArrowRight size={14} />
                    </Button>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
