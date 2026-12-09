import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import {
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  CheckCircle2,
  CreditCard,
  CupSoda,
  HelpCircle,
  KeyRound,
  Lock,
  MapPin,
  Package,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
  X
} from 'lucide-react';
import { itemsApi, metaApi } from '../api/items.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { getDropoffDesk } from '../utils/campusDesks.js';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import { CampusZoneMap } from '../components/items/CampusZoneMap.jsx';
import {
  Badge,
  Button,
  Card,
  FileDropzone,
  Input,
  Stepper
} from '../components/ui/index.js';

const DRAFT_KEY = 'findly_report_draft_v2';
const STEPS = ['Lost or Found', 'What', 'Where & When', 'Photos & Details', 'Review'];

const CATEGORY_ICONS = {
  Electronics: Smartphone,
  Bag: Backpack,
  'ID / Cards': CreditCard,
  Keys: KeyRound,
  Books: BookOpen,
  Clothing: Shirt,
  Accessories: Watch,
  Bottle: CupSoda,
  Other: Package
};

const COLOR_SWATCHES = {
  Black: '#1C1B18',
  White: '#FAF8F4',
  Blue: '#5E747F',
  Red: '#C2492F',
  Green: '#1E7A57',
  Grey: '#8A8475',
  Brown: '#7C4A2D',
  Yellow: '#F2A900',
  Pink: '#D9777F',
  Silver: '#CFC8B8',
  Gold: '#B7791F',
  Multicolor: 'conic-gradient(#C2492F, #F2A900, #1E7A57, #7C4A2D, #1C1B18, #FAF8F4, #C2492F)'
};

function todayStr(offsetDays = 0) {
  return format(subDays(new Date(), offsetDays), 'yyyy-MM-dd');
}

const initialDraft = {
  type: 'lost',
  title: '',
  category: 'Electronics',
  color: 'Black',
  brand: '',
  zone: 'Library',
  exactLocationNote: '',
  dateFrom: todayStr(0),
  dateTo: todayStr(0),
  description: '',
  privateDetails: '',
  contactPreference: 'Email'
};

export default function ReportPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => {
    const paramType = searchParams.get('type');
    const paramCategory = searchParams.get('category');
    const paramZone = searchParams.get('zone');
    const override = {
      ...(paramType === 'lost' || paramType === 'found' ? { type: paramType } : {}),
      ...(paramCategory ? { category: paramCategory } : {}),
      ...(paramZone ? { zone: paramZone } : {})
    };
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved
        ? { ...initialDraft, ...JSON.parse(saved), ...override }
        : { ...initialDraft, ...override };
    } catch {
      return { ...initialDraft, ...override };
    }
  });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  const { data: meta } = useQuery({
    queryKey: ['meta'],
    queryFn: metaApi.get
  });

  const zones = meta?.zones?.map(z => z.name) || [
    'Main Gate',
    'Admin Block',
    'Academic Block',
    'Library',
    'Cafeteria',
    'Sports Complex',
    'Hostel A',
    'Hostel B',
    'Parking'
  ];
  const categories = meta?.categories?.map(c => c.name) || Object.keys(CATEGORY_ICONS);
  const colors = meta?.colors || Object.keys(COLOR_SWATCHES);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [draft]);

  const photoPreviews = useMemo(
    () =>
      photos.map(file => ({
        file,
        url: URL.createObjectURL(file)
      })),
    [photos]
  );

  useEffect(() => {
    return () => {
      photoPreviews.forEach(p => URL.revokeObjectURL(p.url));
    };
  }, [photoPreviews]);

  const debouncedDraft = useDebounce(draft, 350);
  const hasClues =
    step >= 1 &&
    (debouncedDraft.title.trim().length >= 2 || debouncedDraft.description.trim().length >= 3);

  const { data: previewData, isFetching: previewLoading } = useQuery({
    queryKey: ['preview-matches', debouncedDraft],
    queryFn: () => itemsApi.previewMatches(debouncedDraft),
    enabled: hasClues
  });

  const suggestions = hasClues ? previewData?.matches || [] : [];

  function update(field, value) {
    setDraft(prev => ({ ...prev, [field]: value }));
  }

  function addPhotos(files) {
    setPhotos(prev => [...prev, ...files].slice(0, 4));
  }

  function canAdvance() {
    if (step === 1) {
      return draft.title.trim().length >= 2 && draft.description.trim().length >= 3;
    }
    return true;
  }

  function handleNext() {
    if (step === 1 && !canAdvance()) {
      toast.warning('Add a short title and description before continuing.');
      return;
    }
    if (step === 2 && draft.dateFrom && draft.dateTo) {
      const fromMs = new Date(draft.dateFrom).getTime();
      const toMs = new Date(draft.dateTo).getTime();
      if (toMs < fromMs) {
        toast.warning('"To" date cannot be earlier than "From" date.');
        return;
      }
      if (toMs - fromMs > 31 * 24 * 60 * 60 * 1000) {
        toast.warning('Date range cannot exceed 31 days.');
        return;
      }
    }
    setStep(s => Math.min(STEPS.length - 1, s + 1));
  }

  async function handleSubmit() {
    if (!draft.title.trim() || !draft.description.trim()) {
      toast.error('Please add a title and description.');
      setStep(1);
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(draft).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
      });
      photos.forEach(file => fd.append('photos', file));
      const res = await itemsApi.create(fd);
      localStorage.removeItem(DRAFT_KEY);
      toast.success("Report submitted. We'll tell you when something matches.");
      setSubmittedResult({ item: res.item, matches: res.matches || [] });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  function resetWizard() {
    setSubmittedResult(null);
    setDraft(initialDraft);
    setPhotos([]);
    setStep(0);
  }

  if (submittedResult?.item) {
    const created = submittedResult.item;
    const instantMatches = submittedResult.matches.slice(0, 3);
    const desk = getDropoffDesk(created.zone);
    return (
      <div className="stack-lg" style={{ maxWidth: 760, marginInline: 'auto' }}>
        <Card style={{ padding: 'var(--space-6)' }}>
          <div className="stack-md">
            <div className="row-sm" style={{ color: 'var(--color-success)' }}>
              <CheckCircle2 size={28} strokeWidth={1.75} />
              <div>
                <h2 style={{ margin: 0 }}>Report published</h2>
                <p className="text-sm text-muted">
                  Your {created.type} report for “{created.title}” is now live.
                </p>
              </div>
            </div>

            <div className="row-sm row-wrap" style={{ gap: 'var(--space-2)' }}>
              <Badge variant={created.type === 'lost' ? 'lost' : 'found'}>
                {created.type}
              </Badge>
              <Badge variant="neutral">{created.category}</Badge>
              <Badge variant="neutral">{created.zone}</Badge>
              {created.color && <Badge variant="neutral">{created.color}</Badge>}
            </div>

            <div className="row-sm row-wrap" style={{ paddingTop: 'var(--space-2)' }}>
              <Button onClick={() => navigate(`/app/items/${created._id}`)}>
                View my report
              </Button>
              <Button variant="secondary" onClick={resetWizard}>
                Report another item
              </Button>
            </div>

            {created.type === 'found' && (
              <div
                className="stack-xs"
                style={{
                  marginTop: 'var(--space-2)',
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--found-tint)',
                  border: '1px solid var(--found)'
                }}
              >
                <strong className="text-sm">Prefer to drop it off with Security?</strong>
                <span className="text-xs text-muted">
                  Nearest desk for {created.zone}: <strong>{desk.desk}</strong> ({desk.hours}) —{' '}
                  {desk.walk}
                </span>
              </div>
            )}
          </div>
        </Card>

        {instantMatches.length > 0 && (
          <Card>
            <div className="stack-md">
              <div className="row-between">
                <div className="row-xs">
                  <Sparkles size={18} color="var(--brand)" strokeWidth={1.75} />
                  <h3>Top instant matches ({instantMatches.length})</h3>
                </div>
                <Button variant="ghost" size="sm" onClick={() => navigate('/app/matches')}>
                  View all matches
                </Button>
              </div>
              <div className="stack-sm">
                {instantMatches.map(m => {
                  const target =
                    m.otherItem ||
                    (created.type === 'lost' ? m.foundItem : m.lostItem) ||
                    m.item;
                  if (!target?._id) return null;
                  return (
                    <div
                      key={m._id || target._id}
                      className="row-between"
                      style={{
                        padding: 'var(--space-3)',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-2)'
                      }}
                    >
                      <div className="stack-xs">
                        <strong>{target.title}</strong>
                        <span className="text-xs text-muted">
                          {target.zone} · {target.category}
                        </span>
                      </div>
                      <div className="row-sm">
                        <Badge variant={m.score >= 75 ? 'success' : 'info'}>
                          {m.score}% match
                        </Badge>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => navigate(`/app/items/${target._id}`)}
                        >
                          Inspect
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="NEW REPORT"
        title="Report an item"
        description="Draft saves automatically as you go. Live matches update while you type."
        actions={<Badge variant="neutral">Draft saved</Badge>}
      />

      <Stepper steps={STEPS} current={step} />

      <div
        style={{
          display: 'grid',
          gap: 'var(--space-6)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          alignItems: 'start'
        }}
      >
        {/* Main Wizard Card */}
        <Card>
          <div className="stack-lg">
            {step === 0 && (
              <div className="stack-md">
                <div className="stack-xs">
                  <h3>What happened?</h3>
                  <p className="text-sm text-muted">Choose whether you lost or found this item.</p>
                </div>

                <div
                  className="grid-responsive"
                  style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
                >
                  {[
                    {
                      value: 'lost',
                      title: 'I lost something',
                      desc: 'Get notified as soon as a matching found report appears.',
                      icon: Search,
                      tint: 'var(--lost-tint)',
                      fg: 'var(--lost)'
                    },
                    {
                      value: 'found',
                      title: 'I found something',
                      desc: 'Add a hidden detail so only the true owner can claim it.',
                      icon: CheckCircle2,
                      tint: 'var(--found-tint)',
                      fg: 'var(--found)'
                    }
                  ].map(opt => {
                    const active = draft.type === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update('type', opt.value)}
                        style={{
                          textAlign: 'left',
                          padding: 'var(--space-5)',
                          borderRadius: 'var(--radius-lg)',
                          border: `2px solid ${active ? opt.fg : 'var(--border)'}`,
                          background: active ? opt.tint : 'var(--surface)',
                          transition: 'all 150ms ease'
                        }}
                      >
                        <div className="stack-sm">
                          <div className="row-between">
                            <span
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: 10,
                                background: opt.tint,
                                color: opt.fg,
                                display: 'grid',
                                placeItems: 'center'
                              }}
                            >
                              <Icon size={20} strokeWidth={1.75} />
                            </span>
                            {active && <Check size={18} color={opt.fg} strokeWidth={2.5} />}
                          </div>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>
                            {opt.title}
                          </strong>
                          <span className="text-xs text-muted">{opt.desc}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="stack-md">
                <h3>What is it?</h3>
                <Input
                  label="Short title"
                  placeholder="e.g. Black HP laptop backpack"
                  maxLength={70}
                  value={draft.title}
                  onChange={e => update('title', e.target.value)}
                  required
                />

                <div className="stack-xs">
                  <span className="ui-field__label">Category</span>
                  <div className="row-xs row-wrap">
                    {categories.map(cat => {
                      const active = draft.category === cat;
                      const CatIcon = CATEGORY_ICONS[cat] || Package;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => update('category', cat)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            minHeight: 36,
                            padding: '0 12px',
                            borderRadius: 'var(--radius-pill)',
                            border: `1px solid ${active ? 'var(--ink)' : 'var(--border-strong)'}`,
                            background: active ? 'var(--ink)' : 'var(--surface)',
                            color: active ? 'var(--bg)' : 'var(--text)',
                            fontSize: 'var(--text-xs)',
                            fontWeight: 600
                          }}
                        >
                          <CatIcon size={14} strokeWidth={1.75} />
                          <span>{cat}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="stack-xs">
                  <span className="ui-field__label">
                    Primary color: <strong className="text-muted">{draft.color}</strong>
                  </span>
                  <div className="row-xs row-wrap">
                    {colors.map(c => {
                      const active = draft.color === c;
                      const isLight = ['White', 'Silver', 'Yellow'].includes(c);
                      return (
                        <button
                          key={c}
                          type="button"
                          title={c}
                          aria-label={`Color ${c}`}
                          onClick={() => update('color', c)}
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 999,
                            background: COLOR_SWATCHES[c] || '#8A8475',
                            border: active
                              ? '2px solid var(--focus)'
                              : '1px solid var(--border-strong)',
                            boxShadow: active ? '0 0 0 2px var(--brand-tint)' : 'none',
                            display: 'grid',
                            placeItems: 'center',
                            color: isLight ? '#1C1B18' : '#FFFFFF'
                          }}
                        >
                          {active && <Check size={14} strokeWidth={2.5} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                  label="Brand (optional)"
                  placeholder="e.g. Apple, Sony, Wildcraft"
                  maxLength={60}
                  value={draft.brand}
                  onChange={e => update('brand', e.target.value)}
                />

                <Input
                  label="Description"
                  multiline
                  rows={3}
                  maxLength={700}
                  placeholder="Add stickers, scratches, contents, or other clues…"
                  value={draft.description}
                  onChange={e => update('description', e.target.value)}
                  required
                />
              </div>
            )}

            {step === 2 && (
              <div className="stack-md">
                <h3>Where and when?</h3>

                <div className="stack-xs">
                  <span className="ui-field__label">
                    Campus zone: <strong className="text-muted">{draft.zone}</strong>
                  </span>
                  <CampusZoneMap
                    selectedZone={draft.zone}
                    onSelectZone={z => update('zone', z)}
                  />
                  <div
                    style={{
                      display: 'grid',
                      gap: 'var(--space-2)',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))'
                    }}
                  >
                    {zones.map(z => {
                      const active = draft.zone === z;
                      return (
                        <button
                          key={z}
                          type="button"
                          onClick={() => update('zone', z)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            minHeight: 42,
                            padding: '8px 12px',
                            borderRadius: 'var(--radius-sm)',
                            border: `1.5px solid ${active ? 'var(--brand)' : 'var(--border)'}`,
                            background: active ? 'var(--brand-tint)' : 'var(--surface)',
                            color: 'var(--text)',
                            fontSize: 'var(--text-xs)',
                            fontWeight: active ? 700 : 500,
                            textAlign: 'left'
                          }}
                        >
                          <MapPin
                            size={14}
                            color={active ? 'var(--focus)' : 'var(--text-3)'}
                            strokeWidth={1.75}
                          />
                          <span>{z}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Input
                  label="Exact location note (optional)"
                  placeholder="e.g. 2nd floor reading table near window"
                  maxLength={160}
                  value={draft.exactLocationNote}
                  onChange={e => update('exactLocationNote', e.target.value)}
                />

                <div className="stack-xs">
                  <span className="ui-field__label">Date window</span>
                  <div className="row-xs row-wrap">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const d = todayStr(0);
                        update('dateFrom', d);
                        update('dateTo', d);
                      }}
                    >
                      Today
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const d = todayStr(1);
                        update('dateFrom', d);
                        update('dateTo', d);
                      }}
                    >
                      Yesterday
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        update('dateFrom', todayStr(7));
                        update('dateTo', todayStr(0));
                      }}
                    >
                      Last 7 days
                    </Button>
                  </div>
                </div>

                <div className="row-md row-wrap">
                  <Input
                    label="From"
                    type="date"
                    value={draft.dateFrom}
                    onChange={e => update('dateFrom', e.target.value)}
                    required
                  />
                  <Input
                    label="To"
                    type="date"
                    value={draft.dateTo}
                    onChange={e => update('dateTo', e.target.value)}
                    required
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="stack-md">
                <h3>Photos &amp; ownership details</h3>

                <FileDropzone
                  multiple
                  onFiles={addPhotos}
                  label="Drag photos here or tap to upload (up to 4)"
                  hint="JPG, PNG, or WebP · EXIF location metadata is stripped automatically."
                />

                {photoPreviews.length > 0 && (
                  <div
                    style={{
                      display: 'grid',
                      gap: 'var(--space-3)',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))'
                    }}
                  >
                    {photoPreviews.map((p, idx) => (
                      <div
                        key={p.url}
                        style={{
                          position: 'relative',
                          aspectRatio: '4 / 3',
                          borderRadius: 'var(--radius-md)',
                          overflow: 'hidden',
                          border: '1px solid var(--border)'
                        }}
                      >
                        <img
                          src={p.url}
                          alt={p.file.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        {idx === 0 && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: 6,
                              left: 6,
                              padding: '2px 6px',
                              borderRadius: 6,
                              background: '#1C1B18',
                              color: '#F3F0E9',
                              fontSize: 10,
                              fontWeight: 600
                            }}
                          >
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove ${p.file.name}`}
                          onClick={() => setPhotos(prev => prev.filter((_, i) => i !== idx))}
                          style={{
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            width: 24,
                            height: 24,
                            borderRadius: 999,
                            border: 'none',
                            background: '#1C1B18',
                            color: '#FAF8F4',
                            display: 'grid',
                            placeItems: 'center'
                          }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {draft.type === 'found' && (
                  <div
                    className="stack-sm"
                    style={{
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--brand-tint)',
                      border: '1px solid var(--brand)'
                    }}
                  >
                    <div className="row-xs text-xs" style={{ fontWeight: 700 }}>
                      <Lock size={14} strokeWidth={1.75} />
                      <span>PRIVATE IDENTIFYING DETAIL (HIDDEN FROM PUBLIC)</span>
                    </div>
                    <Input
                      multiline
                      rows={2}
                      maxLength={500}
                      placeholder="e.g. Lock screen is a golden retriever, or initials written inside."
                      value={draft.privateDetails}
                      onChange={e => update('privateDetails', e.target.value)}
                    />
                  </div>
                )}

                <div className="stack-xs">
                  <span className="ui-field__label">Preferred handover method</span>
                  <div className="row-xs row-wrap">
                    {['Email', 'Campus security desk', 'Class representative'].map(opt => {
                      const active = draft.contactPreference === opt;
                      return (
                        <Button
                          key={opt}
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          onClick={() => update('contactPreference', opt)}
                        >
                          {opt}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="stack-md">
                <h3>Review &amp; publish</h3>
                <div
                  className="stack-sm"
                  style={{
                    padding: 'var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)'
                  }}
                >
                  <div className="row-between">
                    <Badge variant={draft.type}>{draft.type.toUpperCase()}</Badge>
                    <button type="button" className="link-inline text-xs" onClick={() => setStep(1)}>
                      Edit details
                    </button>
                  </div>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
                    {draft.title || 'Untitled item'}
                  </strong>
                  <p className="text-sm text-muted">{draft.description}</p>
                  <div className="row-sm row-wrap text-xs text-muted">
                    <span>{draft.category}</span>
                    <span>· {draft.color}</span>
                    {draft.brand && <span>· {draft.brand}</span>}
                    <span>· {draft.zone}</span>
                    <span>
                      · {draft.dateFrom} to {draft.dateTo}
                    </span>
                  </div>
                  <div className="row-between text-xs text-subtle">
                    <span>{photos.length} photo(s) attached</span>
                    <button type="button" className="link-inline text-xs" onClick={() => setStep(3)}>
                      Edit photos
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="row-between" style={{ paddingTop: 'var(--space-2)' }}>
              <Button
                variant="secondary"
                disabled={step === 0}
                onClick={() => setStep(s => Math.max(0, s - 1))}
              >
                <ArrowLeft size={16} /> Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button onClick={handleNext}>
                  Continue <ArrowRight size={16} />
                </Button>
              ) : (
                <Button variant="accent" loading={busy} onClick={handleSubmit}>
                  Publish report
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Live Matches Side Panel */}
        <Card>
          <div className="stack-md">
            <div className="row-between">
              <div className="row-xs">
                <Sparkles size={18} color="var(--brand)" strokeWidth={1.75} />
                <h3>Possible matches</h3>
              </div>
              <Badge variant={previewLoading ? 'info' : 'neutral'}>
                {previewLoading ? 'Checking…' : `${suggestions.length} found`}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Updates automatically as you enter details so you can spot existing reports right away.
            </p>
            {suggestions.length ? (
              <div className="stack-sm">
                {suggestions.slice(0, 4).map(m => (
                  <div
                    key={m.item._id}
                    className="row-between"
                    style={{
                      padding: 'var(--space-3)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div className="stack-xs" style={{ minWidth: 0 }}>
                      <strong className="text-sm">{m.item.title}</strong>
                      <span className="text-xs text-muted">
                        {m.item.zone} · {m.item.category}
                      </span>
                    </div>
                    <Badge variant="found">{m.score}%</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="row-xs text-sm text-muted">
                <HelpCircle size={16} strokeWidth={1.75} />
                <span>
                  {hasClues
                    ? 'No matching open reports yet. Publish to get notified when one arrives.'
                    : 'Enter a title or description on Step 2 to see live matches.'}
                </span>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
