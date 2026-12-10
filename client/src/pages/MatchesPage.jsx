import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, ChevronDown, ChevronUp, MapPin, RotateCcw, Sparkles, X } from 'lucide-react';
import { matchesApi } from '../api/matches.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getItemThumb, handleItemImageError } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, EmptyState, InlineLoader, Skeleton, Tabs } from '../components/ui/index.js';

const LABEL_COLOR = {
  Strong: 'var(--found)',
  Likely: 'var(--brand)',
  Possible: 'var(--text-3)'
};

const LABEL_BADGE = {
  Strong: 'success',
  Likely: 'warning',
  Possible: 'neutral'
};

function MatchScoreRing({ score, label }) {
  const color = LABEL_COLOR[label] || 'var(--text-3)';
  const circumference = 2 * Math.PI * 23;
  const dash = Math.round((Math.min(100, Math.max(0, score)) / 100) * circumference);

  return (
    <div className="stack-xs" style={{ alignItems: 'center', flexShrink: 0 }}>
      <svg width="60" height="60" viewBox="0 0 56 56" aria-label={`${score}% ${label} match`}>
        <circle cx="28" cy="28" r="23" fill="none" stroke="var(--border)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r="23"
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
          transform="rotate(-90 28 28)"
        />
        <text
          x="28"
          y="33"
          textAnchor="middle"
          fontFamily="var(--font-display)"
          fontSize="14"
          fontWeight="700"
          fill="var(--text)"
        >
          {score}%
        </text>
      </svg>
      <Badge variant={LABEL_BADGE[label] || 'neutral'}>{label}</Badge>
    </div>
  );
}

export default function MatchesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState({});

  const queryStatus = filter === 'saved' ? 'saved' : filter === 'dismissed' ? 'dismissed' : undefined;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['my-matches', queryStatus || 'active'],
    queryFn: () => matchesApi.mine(queryStatus ? { status: queryStatus } : {}),
    placeholderData: keepPreviousData
  });

  const allMatches = data?.data || [];
  const matches = allMatches.filter(m => {
    if (filter === 'strong') return m.score >= 75;
    if (filter === 'likely') return m.score >= 55 && m.score < 75;
    return true;
  });

  async function handleDismiss(id) {
    try {
      await matchesApi.dismiss(id);
      await queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      toast.info('Match dismissed.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleSave(id) {
    try {
      await matchesApi.save(id);
      await queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      toast.success('Match saved to your Saved tab.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function handleRestore(id) {
    try {
      await matchesApi.restore(id);
      await queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      toast.success('Match restored to active list.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="SMART MATCHING"
        title="Smart matches"
        description="Lost and found pairs scored across category, color, campus zone distance, dates, and clues."
        actions={isFetching && !isLoading ? <InlineLoader label="Updating matches…" /> : null}
      />

      <Tabs
        tabs={[
          { key: 'all', label: `Active${!queryStatus ? ` (${allMatches.length})` : ''}` },
          {
            key: 'strong',
            label: `Strong 75%+${!queryStatus ? ` (${allMatches.filter(m => m.score >= 75).length})` : ''}`
          },
          {
            key: 'likely',
            label: `Likely 55–74%${!queryStatus ? ` (${allMatches.filter(m => m.score >= 55 && m.score < 75).length})` : ''}`
          },
          { key: 'saved', label: 'Saved' },
          { key: 'dismissed', label: 'Dismissed' }
        ]}
        activeKey={filter}
        onChange={setFilter}
      />

      {isLoading && (
        <div className="stack-md">
          {[1, 2, 3].map(n => (
            <Card key={n}>
              <Skeleton height={130} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && matches.length === 0 && (
        <EmptyState
          icon={<Sparkles size={22} />}
          title="No matches yet"
          description="We'll notify you the moment a lost or found report fits yours."
          action={
            <Link to="/app/browse">
              <Button variant="secondary">Browse all reports</Button>
            </Link>
          }
        />
      )}

      {!isLoading && matches.length > 0 && (
        <div className="stack-md">
          {matches.map(m => {
            const isExpanded = Boolean(expanded[m._id]);
            const breakdown = m.breakdown || {};
            return (
              <Card key={m._id}>
                <div className="stack-md">
                  <div
                    style={{
                      display: 'grid',
                      gap: 'var(--space-4)',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      alignItems: 'center'
                    }}
                  >
                    {[
                      { role: 'Lost', doc: m.lostItem, badge: 'lost' },
                      null,
                      { role: 'Found', doc: m.foundItem, badge: 'found' }
                    ].map((entry, idx) => {
                      if (!entry) {
                        return (
                          <div key="ring" style={{ display: 'flex', justifyContent: 'center' }}>
                            <MatchScoreRing score={m.score} label={m.label} />
                          </div>
                        );
                      }
                      const { role, doc, badge } = entry;
                      return (
                        <Link
                          key={role + idx}
                          to={`/app/items/${doc._id}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-3)',
                            padding: 'var(--space-3)',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--surface-2)',
                            border: '1px solid var(--border)'
                          }}
                        >
                          <img
                            src={getItemThumb(doc)}
                            alt={doc.title}
                            onError={e => handleItemImageError(e, doc.category)}
                            style={{
                              width: 68,
                              height: 60,
                              borderRadius: 'var(--radius-sm)',
                              objectFit: 'cover',
                              flexShrink: 0
                            }}
                          />
                          <div className="stack-xs" style={{ minWidth: 0, flex: 1 }}>
                            <Badge variant={badge}>{role}</Badge>
                            <strong
                              className="text-sm"
                              style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap'
                              }}
                            >
                              {doc.title}
                            </strong>
                            <span className="row-xs text-xs text-muted">
                              <MapPin size={12} strokeWidth={1.75} /> {doc.zone} · {doc.category}
                            </span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>

                  {isExpanded && (
                    <div
                      className="stack-sm"
                      style={{
                        padding: 'var(--space-4)',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--surface-2)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      {m.explanations?.length > 0 && (
                        <div className="row-xs row-wrap">
                          {m.explanations.map(text => (
                            <Badge key={text} variant="neutral">
                              {text}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div
                        style={{
                          display: 'grid',
                          gap: 'var(--space-3)',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))'
                        }}
                      >
                        {Object.entries(breakdown).map(([k, v]) => (
                          <div key={k} className="stack-xs">
                            <div className="row-between text-xs">
                              <span style={{ textTransform: 'capitalize' }}>{k}</span>
                              <strong className="tabular">{v}%</strong>
                            </div>
                            <div
                              style={{
                                height: 6,
                                borderRadius: 999,
                                background: 'var(--border)',
                                overflow: 'hidden'
                              }}
                            >
                              <div
                                style={{
                                  width: `${v}%`,
                                  height: '100%',
                                  background: LABEL_COLOR[m.label] || 'var(--brand)'
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="row-between row-wrap">
                    <div className="row-xs">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpanded(p => ({ ...p, [m._id]: !p[m._id] }))}
                      >
                        Why this matched{' '}
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </Button>
                      {filter !== 'saved' && filter !== 'dismissed' && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSave(m._id)}
                            aria-label="Save match"
                          >
                            <Bookmark size={15} /> Save
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDismiss(m._id)}
                            aria-label="Dismiss match"
                          >
                            <X size={15} /> Not a match
                          </Button>
                        </>
                      )}
                      {(filter === 'saved' || filter === 'dismissed') && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRestore(m._id)}
                          aria-label="Restore match"
                        >
                          <RotateCcw size={15} /> Restore
                        </Button>
                      )}
                    </div>
                    {(() => {
                      const isLostOwner =
                        String(m.lostItem?.reportedBy?._id || m.lostItem?.reportedBy) ===
                        String(user?.id);
                      const targetId = isLostOwner ? m.foundItem._id : m.lostItem._id;
                      return (
                        <Link to={`/app/items/${targetId}`}>
                          <Button size="sm" variant="accent">
                            {isLostOwner ? 'This is mine / Claim' : 'View lost report'}
                          </Button>
                        </Link>
                      );
                    })()}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
