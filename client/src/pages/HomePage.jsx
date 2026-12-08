import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Lightbulb,
  Plus,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import { itemsApi } from '../api/items.js';
import { matchesApi } from '../api/matches.js';
import { claimsApi } from '../api/claims.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ItemCard } from '../components/items/ItemCard.jsx';
import { Button, Card, Skeleton } from '../components/ui/index.js';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HomePage() {
  const { user } = useAuth();
  const [tipDismissed, setTipDismissed] = useState(false);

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
  const { data: recentData, isLoading: loadingRecent } = useQuery({
    queryKey: ['items', { page: 1, pageSize: 4 }],
    queryFn: () => itemsApi.list({ page: 1, pageSize: 4 })
  });

  const myItems = mineData?.items || [];
  const matches = matchData?.data || [];
  const claims = claimData?.data || [];
  const recent = recentData?.data || [];

  const openMine = myItems.filter(i => i.status === 'open').length;
  const activeClaims = claims.filter(
    c => !['rejected', 'cancelled', 'handed_over'].includes(c.status)
  ).length;
  const returnedMine = myItems.filter(i => ['returned', 'closed'].includes(i.status)).length;
  const pendingReview = claims.filter(
    c =>
      ['pending', 'proof_submitted'].includes(c.status) &&
      String(c.item?.reportedBy?._id || c.item?.reportedBy) === String(user?.id)
  );

  const firstName = user?.name?.split(' ')[0] || 'there';
  const todayLabel = format(new Date(), 'EEEE, d MMM');

  return (
    <div className="stack-lg">
      {/* Greeting Header */}
      <div className="row-between row-wrap">
        <div className="stack-xs">
          <span className="text-xs text-subtle" style={{ fontWeight: 600, letterSpacing: '0.06em' }}>
            {todayLabel.toUpperCase()}
          </span>
          <h1>
            {getGreeting()}, {firstName}
          </h1>
        </div>
        <div className="row-sm">
          <Link to="/app/browse">
            <Button variant="secondary">
              <Search size={16} strokeWidth={1.75} /> Browse
            </Button>
          </Link>
          <Link to="/app/report">
            <Button variant="accent">
              <Plus size={16} strokeWidth={2} /> Report an item
            </Button>
          </Link>
        </div>
      </div>

      {/* Email verification banner */}
      {!user?.emailVerified && (
        <div className="alert alert--info row-between row-wrap">
          <div className="row-sm">
            <AlertCircle size={18} strokeWidth={1.75} />
            <span>Verify your campus email to post reports and submit ownership claims.</span>
          </div>
          <Link to="/verify-email">
            <Button size="sm" variant="secondary">
              Verify email
            </Button>
          </Link>
        </div>
      )}

      {/* 4 Stat Tiles */}
      <div className="grid-responsive grid-responsive-4">
        {[
          {
            label: 'My open reports',
            value: openMine,
            icon: Search,
            bg: 'var(--surface-2)',
            fg: 'var(--text)'
          },
          {
            label: 'Smart matches',
            value: matches.length,
            icon: Sparkles,
            bg: 'var(--brand-tint)',
            fg: 'var(--text)'
          },
          {
            label: 'Active claims',
            value: activeClaims,
            icon: FileCheck2,
            bg: 'var(--warning-tint)',
            fg: 'var(--warning)'
          },
          {
            label: 'Items returned',
            value: returnedMine,
            icon: CheckCircle2,
            bg: 'var(--found-tint)',
            fg: 'var(--found)'
          }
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
                    color: stat.fg,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}
                >
                  <Icon size={19} strokeWidth={1.75} />
                </span>
                <div className="stack-xs">
                  <strong
                    className="tabular"
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.65rem',
                      lineHeight: 1.05
                    }}
                  >
                    {loadingMine ? '–' : stat.value}
                  </strong>
                  <span className="text-xs text-muted">{stat.label}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Main 2-column workspace */}
      <div
        style={{
          display: 'grid',
          gap: 'var(--space-6)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          alignItems: 'start'
        }}
      >
        {/* Left: Quick Actions + Recent */}
        <div className="stack-lg" style={{ gridColumn: 'span 1' }}>
          <div className="stack-sm">
            <h3>Start a report</h3>
            <div className="stack-sm">
              <Link to="/app/report?type=lost">
                <Card compact interactive>
                  <div className="row-between">
                    <div className="row-md">
                      <span
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          background: 'var(--lost-tint)',
                          color: 'var(--lost)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0
                        }}
                      >
                        <Search size={19} strokeWidth={1.75} />
                      </span>
                      <div className="stack-xs">
                        <strong style={{ fontFamily: 'var(--font-display)' }}>
                          I lost something
                        </strong>
                        <span className="text-xs text-muted">
                          Post details &amp; get matched automatically
                        </span>
                      </div>
                    </div>
                    <ArrowRight size={17} color="var(--text-3)" />
                  </div>
                </Card>
              </Link>

              <Link to="/app/report?type=found">
                <Card compact interactive>
                  <div className="row-between">
                    <div className="row-md">
                      <span
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          background: 'var(--found-tint)',
                          color: 'var(--found)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0
                        }}
                      >
                        <CheckCircle2 size={19} strokeWidth={1.75} />
                      </span>
                      <div className="stack-xs">
                        <strong style={{ fontFamily: 'var(--font-display)' }}>
                          I found something
                        </strong>
                        <span className="text-xs text-muted">
                          Add a hidden detail to return it safely
                        </span>
                      </div>
                    </div>
                    <ArrowRight size={17} color="var(--text-3)" />
                  </div>
                </Card>
              </Link>
            </div>
          </div>

          <Card>
            <div className="stack-md">
              <div className="row-between">
                <h3>Needs your attention</h3>
              </div>
              {pendingReview.length === 0 && matches.length === 0 ? (
                <div className="row-sm text-sm text-muted">
                  <CheckCircle2 size={18} color="var(--found)" strokeWidth={1.75} />
                  <span>You&apos;re all caught up. No pending claims or matches right now.</span>
                </div>
              ) : (
                <div className="stack-sm">
                  {pendingReview.map(c => (
                    <div
                      key={c._id}
                      className="row-between row-wrap"
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-2)'
                      }}
                    >
                      <span className="text-sm row-sm">
                        <FileCheck2 size={16} color="var(--warning)" strokeWidth={1.75} />
                        <span>
                          Review proof for <strong>{c.item?.title}</strong>
                        </span>
                      </span>
                      <Link to={`/app/claims/${c._id}`}>
                        <Button size="sm">Review</Button>
                      </Link>
                    </div>
                  ))}
                  {matches.slice(0, 3).map(m => (
                    <div
                      key={m._id}
                      className="row-between row-wrap"
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-2)'
                      }}
                    >
                      <span className="text-sm row-sm">
                        <Sparkles size={16} color="var(--brand)" strokeWidth={1.75} />
                        <span>
                          <strong className="tabular">{m.score}% match</strong> ·{' '}
                          {m.lostItem?.title}
                        </span>
                      </span>
                      <Link to="/app/matches">
                        <Button size="sm" variant="secondary">
                          View
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {!tipDismissed && (
            <Card compact style={{ background: 'var(--brand-tint)' }}>
              <div className="row-between">
                <div className="row-sm text-xs">
                  <Lightbulb size={16} strokeWidth={1.75} />
                  <span>
                    Press <kbd className="font-mono">/</kbd> to search or{' '}
                    <kbd className="font-mono">n</kbd> to report an item.
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Dismiss tip"
                  onClick={() => setTipDismissed(true)}
                >
                  <X size={15} />
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right: Recent Campus Activity */}
        <div className="stack-sm">
          <div className="row-between">
            <h3>Recent on campus</h3>
            <Link to="/app/browse" className="inline-link text-xs">
              Browse all →
            </Link>
          </div>
          {loadingRecent ? (
            <div className="stack-sm">
              {[1, 2, 3].map(n => (
                <Card key={n} compact>
                  <Skeleton height={120} />
                </Card>
              ))}
            </div>
          ) : recent.length ? (
            <div className="stack-sm">
              {recent.slice(0, 4).map(item => (
                <ItemCard key={item._id} item={item} layout="list" />
              ))}
            </div>
          ) : (
            <Card compact>
              <p className="text-sm text-muted">
                Nothing here yet. Be the first to report an item!
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
