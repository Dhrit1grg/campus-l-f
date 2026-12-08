import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Plus, Sparkles } from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { matchesApi } from '../api/matches.js';
import { claimsApi } from '../api/claims.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Badge, Button, Card, Skeleton } from '../components/ui/index.js';

export default function HomePage() {
  const { user } = useAuth();

  const { data: mineData, isLoading: loadingMine } = useQuery({
    queryKey: ['my-items'],
    queryFn: itemsApi.mine
  });
  const { data: matchData } = useQuery({
    queryKey: ['my-matches'],
    queryFn: matchesApi.mine
  });
  const { data: claimData } = useQuery({
    queryKey: ['claims', 'all'],
    queryFn: () => claimsApi.list()
  });
  const { data: recentData } = useQuery({
    queryKey: ['items', { page: 1, pageSize: 6 }],
    queryFn: () => itemsApi.list({ page: 1, pageSize: 6 })
  });

  const myItems = mineData?.items || [];
  const matches = matchData?.data || [];
  const claims = claimData?.data || [];
  const recent = recentData?.data || [];

  const openMine = myItems.filter(i => i.status === 'open').length;
  const returnedMine = myItems.filter(i => ['returned', 'closed'].includes(i.status)).length;
  const pendingReview = claims.filter(
    c =>
      ['pending', 'proof_submitted'].includes(c.status) &&
      String(c.item?.reportedBy?._id || c.item?.reportedBy) === String(user?.id)
  );

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CAMPUS HOME"
        title={`Hi, ${user?.name?.split(' ')[0] || 'there'}`}
        description="Here’s what needs your attention and what was recently reported on campus."
        actions={
          <Link to="/app/report">
            <Button>
              <Plus size={16} /> Report an item
            </Button>
          </Link>
        }
      />

      {!user?.emailVerified && (
        <Card compact>
          <div className="row-between row-wrap">
            <div className="row-sm" style={{ color: 'var(--color-warning-fg)' }}>
              <AlertCircle size={18} />
              <span className="text-sm">
                Verify your campus email to post reports and submit ownership claims.
              </span>
            </div>
            <Link to="/verify-email">
              <Button size="sm" variant="secondary">
                Verify email
              </Button>
            </Link>
          </div>
        </Card>
      )}

      <div className="grid-responsive grid-responsive-4">
        {[
          { label: 'My open reports', value: openMine, badge: 'neutral' },
          { label: 'Smart matches', value: matches.length, badge: 'primary' },
          { label: 'Active claims', value: claims.filter(c => !['rejected', 'cancelled', 'handed_over'].includes(c.status)).length, badge: 'warning' },
          { label: 'Items returned', value: returnedMine, badge: 'success' }
        ].map(stat => (
          <Card key={stat.label} compact>
            <div className="stack-xs">
              <span className="text-xs text-muted">{stat.label}</span>
              <div className="row-between">
                <strong style={{ fontSize: 'var(--text-2xl)' }}>{stat.value}</strong>
                <Badge variant={stat.badge}>{stat.label.split(' ')[0]}</Badge>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {(pendingReview.length > 0 || matches.length > 0) && (
        <Card>
          <div className="stack-sm">
            <h3>Needs your attention</h3>
            {pendingReview.map(c => (
              <div key={c._id} className="row-between row-wrap">
                <span className="text-sm">
                  Review ownership proof for <strong>{c.item?.title}</strong>
                </span>
                <Link to={`/app/claims/${c._id}`}>
                  <Button size="sm">Review claim</Button>
                </Link>
              </div>
            ))}
            {matches.slice(0, 2).map(m => (
              <div key={m._id} className="row-between row-wrap">
                <span className="text-sm row-xs">
                  <Sparkles size={15} color="var(--color-primary)" />
                  <strong>{m.score}% match</strong> between {m.lostItem?.title} and {m.foundItem?.title}
                </span>
                <Link to="/app/matches">
                  <Button size="sm" variant="secondary">
                    Check match
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}

      <section className="stack-md">
        <div className="row-between">
          <h2>Recent campus reports</h2>
          <Link to="/app/browse" className="text-sm" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
            Browse all →
          </Link>
        </div>
        {loadingMine ? (
          <Skeleton height={140} />
        ) : recent.length ? (
          <div className="grid-responsive">
            {recent.slice(0, 6).map(item => (
              <ItemCard key={item._id} item={item} />
            ))}
          </div>
        ) : (
          <Card compact>
            <div className="row-sm text-sm text-muted">
              <CheckCircle2 size={18} />
              <span>No active reports yet. Be the first to report an item!</span>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
