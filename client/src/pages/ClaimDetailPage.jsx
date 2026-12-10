import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ScanLine,
  Send,
  ShieldAlert,
  Users,
  X
} from 'lucide-react';
import { claimsApi } from '../api/claims.js';
import { getSocket } from '../hooks/useSocket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getItemThumb, handleItemImageError } from '../utils/itemImages.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { Badge, Button, Card, Input, Modal, Skeleton } from '../components/ui/index.js';
import { QrCode } from '../components/ui/QrCode.jsx';
import { QrScannerModal } from '../components/ui/QrScannerModal.jsx';

const QUICK_PROMPTS = [
  'Can you describe a unique mark, sticker, or scratch?',
  'Where and roughly when did you last have it?',
  'Do you have a receipt or earlier photo?'
];

export default function ClaimDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [rejectReason, setRejectReason] = useState('');
  const [handoverCode, setHandoverCode] = useState(() => searchParams.get('handover') || '');
  const [messageBody, setMessageBody] = useState('');
  const [chatPhotos, setChatPhotos] = useState([]);
  const [chatPreviewUrls, setChatPreviewUrls] = useState([]);
  const [lightboxUrl, setLightboxUrl] = useState('');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [typingUser, setTypingUser] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const chatEndRef = useRef(null);
  const chatFileRef = useRef(null);
  const typingTimerRef = useRef(null);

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

  useEffect(() => {
    const urls = chatPhotos.map(f => URL.createObjectURL(f));
    setChatPreviewUrls(urls);
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [chatPhotos]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, typingUser]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !id) return undefined;
    socket.emit('claim:join', id);

    function onTyping(payload) {
      if (String(payload?.claimId) !== String(id)) return;
      if (String(payload?.userId) === String(user?.id)) return;
      setTypingUser(payload.isTyping ? payload.name || 'Someone' : '');
    }

    socket.on('claim:typing', onTyping);
    return () => {
      socket.off('claim:typing', onTyping);
      socket.emit('claim:leave', id);
      clearTimeout(typingTimerRef.current);
    };
  }, [id, user?.id]);

  function notifyTyping(val) {
    setMessageBody(val);
    const socket = getSocket();
    if (!socket || !id) return;
    socket.emit('claim:typing', {
      claimId: id,
      name: user?.name || 'User',
      isTyping: Boolean(val.trim())
    });
    clearTimeout(typingTimerRef.current);
    if (val.trim()) {
      typingTimerRef.current = setTimeout(() => {
        socket.emit('claim:typing', { claimId: id, name: user?.name || 'User', isTyping: false });
      }, 2000);
    }
  }

  if (isLoading) {
    return (
      <div className="stack-lg">
        <Skeleton height={34} width="45%" />
        <div
          style={{
            display: 'grid',
            gap: 'var(--space-5)',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))'
          }}
        >
          <Skeleton height={260} />
          <Skeleton height={340} />
        </div>
      </div>
    );
  }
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
  const canRejectOrCancel = ['pending', 'proof_submitted', 'approved'].includes(claim.status);

  async function runAction(fn, msg) {
    setBusy(true);
    try {
      await fn();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['claim', id] }),
        queryClient.invalidateQueries({ queryKey: ['claims'] }),
        queryClient.invalidateQueries({ queryKey: ['item'] }),
        queryClient.invalidateQueries({ queryKey: ['items'] }),
        queryClient.invalidateQueries({ queryKey: ['my-items'] }),
        queryClient.invalidateQueries({ queryKey: ['security-queue'] })
      ]);
      toast.success(msg);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function sendChat(e) {
    e.preventDefault();
    if (!messageBody.trim() && chatPhotos.length === 0) return;
    try {
      if (chatPhotos.length > 0) {
        const fd = new FormData();
        fd.append('body', messageBody.trim());
        chatPhotos.slice(0, 2).forEach(file => fd.append('photos', file));
        await claimsApi.sendMessage(id, fd);
      } else {
        await claimsApi.sendMessage(id, messageBody.trim());
      }
      setMessageBody('');
      setChatPhotos([]);
      await queryClient.invalidateQueries({ queryKey: ['claim-messages', id] });
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between row-wrap">
        <Link to="/app/claims" className="inline-link row-xs text-sm">
          <ArrowLeft size={16} /> Back to Claims
        </Link>
        {claim.item?._id && (
          <Link to={`/app/items/${claim.item._id}`} className="inline-link row-xs text-sm">
            View item page <ExternalLink size={14} />
          </Link>
        )}
      </div>

      <PageHeader
        eyebrow="CLAIM & VERIFICATION CHAT"
        title={claim.item?.title || 'Claim'}
        description={`Claim status: ${claim.status.replace('_', ' ')}`}
        actions={
          <Badge variant={claim.status === 'handed_over' || claim.status === 'approved' ? 'success' : claim.status === 'rejected' ? 'danger' : 'primary'}>
            {claim.status.replace('_', ' ')}
          </Badge>
        }
      />

      {claim.escalated && (
        <div className="alert alert--warning row-between row-wrap">
          <div className="row-sm">
            <ShieldAlert size={18} />
            <span>
              <strong>Escalated to Security Desk:</strong>{' '}
              {claim.escalationReason || 'Security review requested.'}
            </span>
          </div>
          <Badge variant="danger">Dispute escalated</Badge>
        </div>
      )}

      {claim.status === 'handed_over' && (
        <Card>
          <div className="row-sm" style={{ color: 'var(--found)' }}>
            <CheckCircle2 size={24} />
            <div>
              <strong>Handover complete — Thanks for being a good human!</strong>
              <p className="text-xs text-muted">This item has been safely returned.</p>
            </div>
          </div>
        </Card>
      )}

      <div className="claim-chat-layout">
        {/* Spacious Live Chat Column */}
        <Card>
          <div className="stack-md">
            <div
              className="row-between row-wrap"
              style={{
                paddingBottom: 'var(--space-3)',
                borderBottom: '1px solid var(--border)'
              }}
            >
              <div className="row-sm">
                {claim.item && (
                  <img
                    src={getItemThumb(claim.item)}
                    alt={claim.item.title}
                    onError={e => handleItemImageError(e, claim.item.category)}
                    style={{
                      width: 48,
                      height: 44,
                      borderRadius: 'var(--radius-sm)',
                      objectFit: 'cover',
                      border: '1px solid var(--border)'
                    }}
                  />
                )}
                <div className="stack-xs">
                  <h3 style={{ margin: 0 }}>Live verification chat</h3>
                  <span className="row-xs text-xs text-muted">
                    <Users size={13} />
                    Finder ({claim.item?.reportedBy?.name || 'Reporter'}), Claimant (
                    {claim.claimant?.name || 'Claimant'}), Security &amp; Admin
                  </span>
                </div>
              </div>
              {claim.item?.zone && (
                <Badge variant="neutral">
                  <MapPin size={12} /> {claim.item.zone}
                </Badge>
              )}
            </div>

            <div
              className="stack-sm"
              style={{
                height: 'clamp(360px, 52vh, 540px)',
                overflowY: 'auto',
                padding: 'var(--space-4)',
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)'
              }}
            >
              {messages.length === 0 && (
                <div className="stack-xs" style={{ margin: 'auto', textAlign: 'center', maxWidth: 360 }}>
                  <strong className="text-sm">Start verifying ownership</strong>
                  <span className="text-xs text-muted">
                    Ask item-specific questions here. Campus security and admins can also join this thread at any time.
                  </span>
                </div>
              )}
              {messages.map(m => {
                const senderId = String(m.sender?._id || m.sender || '');
                const mine = senderId === String(user?.id);
                const roleLabel = ['security', 'admin'].includes(m.sender?.role)
                  ? m.sender.role === 'admin'
                    ? 'Admin'
                    : 'Security'
                  : senderId === String(claim.claimant?._id || claim.claimant)
                    ? 'Claimant'
                    : 'Finder';
                return (
                  <div
                    key={m._id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      background: mine ? 'var(--ink)' : 'var(--surface)',
                      color: mine ? 'var(--surface)' : 'var(--text)',
                      border: mine ? 'none' : '1px solid var(--border)',
                      padding: '10px 14px',
                      borderRadius: 12,
                      maxWidth: '82%'
                    }}
                  >
                    <div
                      className="row-xs text-xs"
                      style={{ opacity: 0.78, marginBottom: 4, justifyContent: 'space-between', gap: 12 }}
                    >
                      <strong>
                        {m.sender?.name || 'User'} · {roleLabel}
                      </strong>
                      <span>
                        {m.createdAt ? format(new Date(m.createdAt), 'p') : ''}
                        {mine &&
                          ` · ${
                            (m.readBy || []).some(uid => String(uid) !== String(user?.id))
                              ? '✓✓ Seen'
                              : '✓ Sent'
                          }`}
                      </span>
                    </div>
                    {m.body && (
                      <div className="text-sm" style={{ whiteSpace: 'pre-wrap' }}>
                        {m.body}
                      </div>
                    )}
                    {m.attachments?.length > 0 && (
                      <div className="row-xs row-wrap" style={{ marginTop: m.body ? 6 : 0 }}>
                        {m.attachments.map((att, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setLightboxUrl(att.url)}
                            title="View full photo"
                            style={{
                              border: 'none',
                              padding: 0,
                              background: 'transparent',
                              cursor: 'pointer'
                            }}
                          >
                            <img
                              src={att.thumbUrl || att.url}
                              alt={`Chat attachment ${idx + 1}`}
                              style={{
                                width: 132,
                                height: 102,
                                objectFit: 'cover',
                                borderRadius: 8,
                                border: '1px solid var(--border)'
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {typingUser && (
                <div className="text-xs text-muted" style={{ fontStyle: 'italic', paddingLeft: 4 }}>
                  {typingUser} is typing…
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {canReview && !['rejected', 'cancelled', 'handed_over'].includes(claim.status) && (
              <div className="row-xs row-wrap">
                {QUICK_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    className="pill-chip"
                    onClick={() => setMessageBody(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {!['rejected', 'cancelled'].includes(claim.status) && (
              <div className="chat-composer">
                {chatPreviewUrls.length > 0 && (
                  <div className="row-xs row-wrap">
                    {chatPreviewUrls.map((url, idx) => (
                      <div key={url} className="chat-thumb-preview">
                        <img src={url} alt={`Attachment ${idx + 1}`} />
                        <button
                          type="button"
                          className="chat-thumb-remove"
                          onClick={() => setChatPhotos(p => p.filter((_, i) => i !== idx))}
                          aria-label="Remove photo"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <form className="row-sm" onSubmit={sendChat}>
                  <input
                    ref={chatFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={e => {
                      const files = Array.from(e.target.files || []);
                      if (files.length) setChatPhotos(p => [...p, ...files].slice(0, 2));
                      e.target.value = '';
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => chatFileRef.current?.click()}
                    aria-label="Attach photo"
                    title="Attach photo (max 2)"
                  >
                    <ImagePlus size={16} /> Photo
                  </Button>
                  <Input
                    placeholder="Write a message or attach a photo…"
                    value={messageBody}
                    onChange={e => notifyTyping(e.target.value)}
                  />
                  <Button type="submit" aria-label="Send message">
                    <Send size={16} /> Send
                  </Button>
                </form>
              </div>
            )}
          </div>
        </Card>

        {/* Proof, Verification Actions & Handover Column */}
        <Card>
          <div className="stack-md">
            <h3>Claim details &amp; actions</h3>
            {claim.note ? (
              <div className="stack-xs">
                <span className="text-xs text-muted">Claimant note</span>
                <p className="text-sm" style={{ margin: 0 }}>{claim.note}</p>
              </div>
            ) : (
              <p className="text-sm text-muted">
                No written note attached yet — verify ownership in the live chat.
              </p>
            )}

            {claim.proofAnswers?.length > 0 && (
              <div className="stack-sm">
                {claim.proofAnswers.map((pa, idx) => (
                  <div key={idx} className="stack-xs">
                    <span className="text-xs text-muted">{pa.question}</span>
                    <strong className="text-sm">{pa.answer}</strong>
                  </div>
                ))}
              </div>
            )}

            {claim.proofPhotos?.length > 0 && (
              <div className="stack-xs">
                <span className="text-xs text-muted">Supporting proof photos</span>
                <div className="row-sm row-wrap">
                  {claim.proofPhotos.map((photo, idx) => {
                    const fullUrl = photo?.url || photo;
                    const thumbUrl = photo?.thumbUrl || fullUrl;
                    return (
                      <a key={idx} href={fullUrl} target="_blank" rel="noreferrer">
                        <img
                          src={thumbUrl}
                          alt={`Proof ${idx + 1}`}
                          style={{
                            width: 96,
                            height: 76,
                            objectFit: 'cover',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border)'
                          }}
                        />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {canReview && claim.item?.privateDetails && (
              <div
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--brand-tint)',
                  border: '1px solid var(--brand)'
                }}
              >
                <div className="row-xs text-xs" style={{ fontWeight: 700, color: 'var(--ink)' }}>
                  <ShieldAlert size={14} /> YOUR PRIVATE DETAIL
                </div>
                <p className="text-sm" style={{ marginTop: 4 }}>
                  {claim.item.privateDetails}
                </p>
              </div>
            )}

            {(claim.status === 'approved' || claim.status === 'handed_over') && (
              <div
                className="stack-xs"
                style={{
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)'
                }}
              >
                <span className="text-xs text-muted" style={{ fontWeight: 700 }}>
                  COORDINATE PICKUP
                </span>
                {(() => {
                  const counterparty = isClaimant ? claim.item?.reportedBy : claim.claimant;
                  if (!counterparty) return null;
                  return (
                    <div className="stack-xs text-sm">
                      <strong>{counterparty.name}</strong>
                      {counterparty.email && (
                        <span className="row-xs text-xs text-muted">
                          <Mail size={13} /> {counterparty.email}
                        </span>
                      )}
                      {counterparty.phone && (
                        <span className="row-xs text-xs text-muted">
                          <Phone size={13} /> {counterparty.phone}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {canReview && canRejectOrCancel && (
              <div className="stack-sm">
                {isPending && (
                  <Button
                    loading={busy}
                    onClick={() => runAction(() => claimsApi.approve(id), 'Claim approved! Handover code issued.')}
                  >
                    Approve claim
                  </Button>
                )}
                <div className="row-sm">
                  <Input
                    placeholder="Reason (optional)"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                  />
                  <Button
                    variant="danger"
                    loading={busy}
                    onClick={() =>
                      runAction(
                        () => claimsApi.reject(id, rejectReason),
                        'Claim rejected and item reopened.'
                      )
                    }
                  >
                    {claim.status === 'approved' ? 'Unclaim / Reject' : 'Reject'}
                  </Button>
                </div>
              </div>
            )}

            {isClaimant && canRejectOrCancel && (
              <Button
                variant="secondary"
                loading={busy}
                onClick={() =>
                  runAction(() => claimsApi.cancel(id), 'Claim cancelled and item reopened.')
                }
              >
                Unclaim / Cancel claim
              </Button>
            )}

            {!claim.escalated && canRejectOrCancel && (
              <Button
                variant="ghost"
                size="sm"
                loading={busy}
                onClick={() =>
                  runAction(
                    () => claimsApi.escalate(id, 'Dispute or unresponsive party'),
                    'Claim escalated to Campus Security & Admin.'
                  )
                }
              >
                <ShieldAlert size={15} /> Escalate to Security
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
                  Show this code or let the finder/security scan the QR at pickup.
                </span>
                <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 4 }}>
                  <QrCode
                    value={`${window.location.origin}/app/claims/${claim._id}?handover=${claim.handoverCode}`}
                    size={136}
                    alt="Handover QR code"
                  />
                </div>
              </div>
            )}

            {canReview && claim.status === 'approved' && (
              <div className="stack-sm">
                <div className="row-sm" style={{ alignItems: 'flex-end' }}>
                  <div style={{ flex: 1 }}>
                    <Input
                      label="Enter claimant's 6-digit handover code"
                      placeholder="123456"
                      maxLength={6}
                      value={handoverCode}
                      onChange={e => setHandoverCode(e.target.value)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setScannerOpen(true)}
                    title="Scan claimant handover QR"
                  >
                    <ScanLine size={16} /> Scan QR
                  </Button>
                </div>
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

            <div className="stack-xs" style={{ paddingTop: 'var(--space-2)' }}>
              <span className="text-xs text-muted" style={{ fontWeight: 700 }}>
                CLAIM TIMELINE
              </span>
              <ul className="stack-xs text-xs text-muted" style={{ paddingLeft: 18, margin: 0 }}>
                <li>Submitted on {new Date(claim.createdAt).toLocaleString()}</li>
                {claim.decidedAt && (
                  <li>
                    {claim.status === 'rejected' ? 'Rejected' : 'Approved'} on{' '}
                    {new Date(claim.decidedAt).toLocaleString()}
                  </li>
                )}
                {claim.status === 'cancelled' && <li>Cancelled by claimant</li>}
                {claim.handoverAt && (
                  <li>Handed over on {new Date(claim.handoverAt).toLocaleString()}</li>
                )}
              </ul>
            </div>
          </div>
        </Card>
      </div>
      <Modal open={Boolean(lightboxUrl)} onClose={() => setLightboxUrl('')} title="Chat photo">
        {lightboxUrl && (
          <img
            src={lightboxUrl}
            alt="Chat attachment"
            style={{ width: '100%', borderRadius: 'var(--radius-md)' }}
          />
        )}
      </Modal>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        title="Scan Claimant Handover QR"
        onScan={parsed => {
          if (parsed.type === 'handover' && parsed.code) {
            setHandoverCode(parsed.code);
            toast.success('Handover code captured from QR.');
          } else {
            toast.warning('No 6-digit handover code found in that QR.');
          }
        }}
      />
    </div>
  );
}
