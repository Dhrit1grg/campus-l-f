import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { ArrowRight, FileCheck2, X } from 'lucide-react';
import { claimsApi } from '../api/claims.js';
import { useAuth } from '../context/AuthContext.jsx';
import { getItemThumb, handleItemImageError } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  InlineLoader,
  Input,
  Select,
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

const STATUS_PRIORITY = {
  approved: 0,
  proof_submitted: 1,
  pending: 2,
  handed_over: 3,
  rejected: 4,
  cancelled: 5
};

export default function ClaimsPage() {
  const { user } = useAuth();
  const isStaff = ['security', 'admin'].includes(user?.role);
  const [role, setRole] = useState(isStaff ? 'all' : 'claimant');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['claims', role],
    queryFn: () => claimsApi.list(role),
    placeholderData: keepPreviousData,
    staleTime: 0,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true
  });

  const claims = useMemo(() => data?.data || [], [data]);
  const counts = data?.counts || {};
  const activeCount = claims.filter(c =>
    ['pending', 'proof_submitted', 'approved'].includes(c.status)
  ).length;

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = claims.filter(c => {
      if (statusFilter === 'active') {
        if (!['pending', 'proof_submitted', 'approved'].includes(c.status)) return false;
      } else if (statusFilter === 'escalated') {
        if (!c.escalated) return false;
      } else if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        c.item?.title,
        c.item?.zone,
        c.item?.category,
        c.claimant?.name,
        c.item?.reportedBy?.name
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === 'priority') {
        const escDiff = Number(Boolean(b.escalated)) - Number(Boolean(a.escalated));
        if (escDiff !== 0) return escDiff;
        const pDiff = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9);
        if (pDiff !== 0) return pDiff;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [claims, search, statusFilter, sortBy]);

  const hasFilters = Boolean(search.trim()) || statusFilter !== 'all' || sortBy !== 'newest';

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CLAIMS & HANDOVERS"
        title="Claims"
        description={
          isLoading
            ? 'Loading your claims…'
            : `${claims.length} ${claims.length === 1 ? 'claim' : 'claims'} (${activeCount} active) — review ownership proof, message finders or claimants, and complete handovers.`
        }
        actions={isFetching && !isLoading ? <InlineLoader label="Updating claims…" /> : null}
      />

      <Tabs
        tabs={[
          ...(isStaff
            ? [
                {
                  key: 'all',
                  label:
                    typeof counts.all === 'number'
                      ? `All campus claims (${counts.all})`
                      : 'All campus claims'
                }
              ]
            : []),
          {
            key: 'claimant',
            label:
              typeof counts.claimant === 'number'
                ? `I claimed (${counts.claimant})`
                : 'I claimed'
          },
          {
            key: 'owner',
            label:
              typeof counts.owner === 'number'
                ? `Claims on my items (${counts.owner})`
                : 'Claims on my items'
          }
        ]}
        activeKey={role}
        onChange={setRole}
      />

      <Card compact>
        <div
          style={{
            display: 'grid',
            gap: 'var(--space-2)',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            alignItems: 'end'
          }}
        >
          <Input
            label="Search claims"
            placeholder="Item, zone, finder, or claimant…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <Select
            label="Status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All statuses' },
              { value: 'active', label: 'Active only' },
              { value: 'pending', label: 'Pending' },
              { value: 'proof_submitted', label: 'Proof submitted' },
              { value: 'approved', label: 'Approved' },
              { value: 'handed_over', label: 'Handed over' },
              { value: 'rejected', label: 'Rejected' },
              { value: 'cancelled', label: 'Cancelled' },
              { value: 'escalated', label: 'Escalated only' }
            ]}
          />
          <Select
            label="Sort by"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
              { value: 'priority', label: 'Action priority' }
            ]}
          />
          {hasFilters && (
            <div className="row-xs" style={{ paddingBottom: 2 }}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                  setSortBy('newest');
                }}
              >
                <X size={14} /> Clear ({filteredClaims.length}/{claims.length})
              </Button>
            </div>
          )}
        </div>
      </Card>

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

      {!isLoading && claims.length > 0 && filteredClaims.length === 0 && (
        <EmptyState
          icon={<FileCheck2 size={22} />}
          title="No claims match those filters"
          description="Try clearing your search or choosing a different status filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setSortBy('newest');
              }}
            >
              Reset filters
            </Button>
          }
        />
      )}

      {!isLoading && filteredClaims.length > 0 && (
        <div className="stack-sm">
          {filteredClaims.map(claim => {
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
                        onError={e => handleItemImageError(e, claim.item?.category)}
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
