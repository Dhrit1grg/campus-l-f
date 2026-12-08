import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, CheckCircle2, Copy, KeyRound, Send, ShieldAlert } from 'lucide-react';
import { claimsApi } from '../api/claims.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, Input, Skeleton } from '../components/ui/index.js';

export default function ClaimDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [rejectReason, setRejectReason] = useState('');
  const [handoverCode, setHandoverCode] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['claim', id],
    queryFn: () => claimsApi.get(id)
  });

  const { data: msgData } = useQuery({
    queryKey: ['claim-messages', id],
    queryFn: () => claimsApi.listMessages(id),
    refetchInterval: 5000,
    enabled: Boolean(data?.claim)
  });

  const claim = data?.claim;
  const messages = msgData?.data || [];

  if (isLoading) return <Skeleton height={240} />;
  if (isError || !claim) {
    return (
      <Card>
        <p className="text-sm text-muted">{error?.message || 'Claim not found.'}</p>
      </Card>
    );
  }

  const isClaimant = String(claim.claimant?._id || claim.claimant) === String(user?.id);
  const isOwner = String(claim.item?.reportedBy?._id || claim.item?.reportedBy) === String(user?.id);
  const isStaff = ['security', 'admin'].includes(user?.role);
  const canReview = isOwner || isStaff;
  const isPending = ['pending', 'proof_submitted'].includes(claim.status);

  async function runAction(fn, msg) {
    setBusy(true);
    try {
      await fn();
      await queryClient.invalidateQueries({ queryKey: ['claim', id] });
      toast.success(msg);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendChat(e) {
    e.preventDefault();
    if (!messageBody.trim()) return;
    try {
      await claimsApi.sendMessage(id, messageBody.trim());
      setMessageBody('');
      await queryClient.invalidateQueries({ queryKey: ['claim-messages', id] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="CLAIM DETAIL"
        title={claim.item?.title || 'Claim'}
        description={`Status: ${claim.status.replace('_', ' ')}`}
        actions={<Badge variant="primary">{claim.status.replace('_', ' ')}</Badge>}
      />

      {claim.status === 'handed_over' && (
        <Card>
          <div className="row-sm" style={{ color: 'var(--color-success)' }}>
            <CheckCircle2 size={24} />
            <div>
              <strong>Handover complete — Thanks for being a good human!</strong>
              <p className="text-xs text-muted">This item has been safely returned.</p>
            </div>
          </div>
        </Card>
      )}

      <div
        style={{
          display: 'grid',
          gap: 'var(--space-6)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))'
        }}
      >
        <Card>
          <div className="stack-md">
            <h3>Proof of ownership</h3>
            {claim.proofAnswers?.length ? (
              <div className="stack-sm">
                {claim.proofAnswers.map((pa, idx) => (
                  <div key={idx} className="stack-xs">
                    <span className="text-xs text-muted">{pa.question}</span>
                    <strong className="text-sm">{pa.answer}</strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No proof answers provided.</p>
            )}
            {claim.note && <p className="text-sm">Note: {claim.note}</p>}

            {canReview && claim.item?.privateDetails && (
              <div
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--color-primary-soft)'
                }}
              >
                <div className="row-xs text-xs" style={{ fontWeight: 700, color: 'var(--color-primary)' }}>
                  <ShieldAlert size={14} /> YOUR PRIVATE DETAIL
                </div>
                <p className="text-sm" style={{ marginTop: 4 }}>
                  {claim.item.privateDetails}
                </p>
              </div>
            )}

            {canReview && isPending && (
              <div className="stack-sm">
                <Button
                  loading={busy}
                  onClick={() => runAction(() => claimsApi.approve(id), 'Claim approved! Handover code issued.')}
                >
                  Approve claim
                </Button>
                <div className="row-sm">
                  <Input
                    placeholder="Rejection reason (optional)"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                  />
                  <Button
                    variant="danger"
                    loading={busy}
                    onClick={() => runAction(() => claimsApi.reject(id, rejectReason), 'Claim rejected.')}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            )}

            {isClaimant && isPending && (
              <Button
                variant="secondary"
                loading={busy}
                onClick={() => runAction(() => claimsApi.cancel(id), 'Claim cancelled.')}
              >
                Cancel claim
              </Button>
            )}

            {isClaimant && claim.status === 'approved' && claim.handoverCode && (
              <div
                style={{
                  padding: 'var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--brand-tint)',
                  border: '1px solid var(--brand)'
                }}
                className="stack-sm"
              >
                <div className="row-between">
                  <span className="row-xs text-xs" style={{ fontWeight: 700 }}>
                    <KeyRound size={15} /> YOUR 6-DIGIT HANDOVER CODE
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(claim.handoverCode).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
                <div className="row-xs" style={{ gap: 6 }}>
                  {String(claim.handoverCode)
                    .split('')
                    .map((digit, idx) => (
                      <span
                        key={idx}
                        style={{
                          width: 38,
                          height: 44,
                          borderRadius: 8,
                          background: 'var(--surface)',
                          border: '1px solid var(--border-strong)',
                          display: 'grid',
                          placeItems: 'center',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '1.25rem',
                          fontWeight: 700
                        }}
                      >
                        {digit}
                      </span>
                    ))}
                </div>
                <span className="text-xs text-muted">
                  Show this code to the finder or security desk at pickup.
                </span>
              </div>
            )}

            {canReview && claim.status === 'approved' && (
              <div className="stack-sm">
                <Input
                  label="Enter claimant's 6-digit handover code"
                  placeholder="123456"
                  maxLength={6}
                  value={handoverCode}
                  onChange={e => setHandoverCode(e.target.value)}
                />
                <Button
                  loading={busy}
                  onClick={() =>
                    runAction(() => claimsApi.handover(id, handoverCode), 'Handover confirmed!')
                  }
                >
                  Confirm handover
                </Button>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <div className="stack-md">
            <h3>Claim chat</h3>
            <div
              className="stack-sm"
              style={{
                maxHeight: 280,
                overflowY: 'auto',
                padding: 'var(--space-2)',
                background: 'var(--color-surface-muted)',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              {messages.length === 0 && (
                <span className="text-xs text-muted">Coordinate pickup location & time here.</span>
              )}
              {messages.map(m => {
                const mine = String(m.sender?._id || m.sender) === String(user?.id);
                return (
                  <div
                    key={m._id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      background: mine ? 'var(--color-primary)' : 'var(--color-surface)',
                      color: mine ? '#fff' : 'var(--color-text)',
                      padding: '8px 12px',
                      borderRadius: 10,
                      maxWidth: '85%'
                    }}
                  >
                    <div className="text-xs" style={{ opacity: 0.75 }}>
                      {m.sender?.name || 'User'}
                    </div>
                    <div className="text-sm">{m.body}</div>
                  </div>
                );
              })}
            </div>

            {!['rejected', 'cancelled'].includes(claim.status) && (
              <form className="row-sm" onSubmit={sendChat}>
                <Input
                  placeholder="Write a message…"
                  value={messageBody}
                  onChange={e => setMessageBody(e.target.value)}
                />
                <Button type="submit" aria-label="Send message">
                  <Send size={16} />
                </Button>
              </form>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
