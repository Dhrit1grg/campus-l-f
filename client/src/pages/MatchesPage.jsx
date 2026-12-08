import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Sparkles, X } from 'lucide-react';
import { matchesApi } from '../api/matches.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, EmptyState, Skeleton } from '../components/ui/index.js';

const LABEL_VARIANT = {
  Strong: 'success',
  Likely: 'primary',
  Possible: 'warning'
};

export default function MatchesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['my-matches'],
    queryFn: matchesApi.mine
  });

  const matches = data?.data || [];

  async function handleDismiss(id) {
    try {
      await matchesApi.dismiss(id);
      await queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      toast.info('Match dismissed.');
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="SMART MATCHING"
        title="Possible matches for your reports"
        description="Automatically ranked across category, color, campus zone proximity, dates, and description."
      />

      {isLoading && (
        <div className="stack-md">
          {[1, 2, 3].map(n => (
            <Card key={n}>
              <Skeleton height={120} />
            </Card>
          ))}
        </div>
      )}

      {!isLoading && matches.length === 0 && (
        <EmptyState
          icon={<Sparkles size={22} />}
          title="No matches yet"
          description="When a lost or found report resembles yours, it will appear here automatically."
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
                  <div className="row-between row-wrap">
                    <div className="row-sm">
                      <Badge variant={LABEL_VARIANT[m.label] || 'neutral'}>
                        {m.score}% · {m.label}
                      </Badge>
                      {m.status === 'new' && <Badge variant="info">New</Badge>}
                    </div>
                    <div className="row-xs">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setExpanded(p => ({ ...p, [m._id]: !p[m._id] }))}
                      >
                        Why this matched {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDismiss(m._id)}
                        aria-label="Dismiss match"
                      >
                        <X size={16} /> Not a match
                      </Button>
                    </div>
                  </div>

                  <div className="grid-responsive">
                    {[
                      { role: 'Lost', doc: m.lostItem, badge: 'lost' },
                      { role: 'Found', doc: m.foundItem, badge: 'found' }
                    ].map(({ role, doc, badge }) => (
                      <Link
                        key={role}
                        to={`/app/items/${doc._id}`}
                        style={{
                          padding: 'var(--space-3)',
                          borderRadius: 'var(--radius-md)',
                          background: 'var(--color-surface-muted)',
                          display: 'block'
                        }}
                      >
                        <div className="stack-xs">
                          <Badge variant={badge}>{role}</Badge>
                          <strong>{doc.title}</strong>
                          <span className="text-xs text-muted">
                            {doc.category} · {doc.color} · {doc.zone}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {isExpanded && (
                    <div
                      className="stack-sm"
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--color-border)'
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
                          gap: 'var(--space-2)',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))'
                        }}
                      >
                        {Object.entries(breakdown).map(([k, v]) => (
                          <div key={k} className="stack-xs">
                            <div className="row-between text-xs">
                              <span style={{ textTransform: 'capitalize' }}>{k}</span>
                              <strong>{v}%</strong>
                            </div>
                            <div
                              style={{
                                height: 6,
                                borderRadius: 999,
                                background: 'var(--color-surface-muted)',
                                overflow: 'hidden'
                              }}
                            >
                              <div
                                style={{
                                  width: `${v}%`,
                                  height: '100%',
                                  background: 'var(--color-primary)'
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="row-sm">
                    <Link to={`/app/items/${m.foundItem._id}`}>
                      <Button size="sm">View & claim found item</Button>
                    </Link>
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
