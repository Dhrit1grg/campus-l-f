import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { Check, HelpCircle, Sparkles, Trash2 } from 'lucide-react';
import { itemsApi, metaApi } from '../api/items.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import {
  Badge,
  Button,
  Card,
  FileDropzone,
  Input,
  Select,
  Stepper
} from '../components/ui/index.js';

const DRAFT_KEY = 'findly_report_draft_v1';
const STEPS = ['Lost or Found', 'What', 'Where & When', 'Photos & Details'];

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
  const { toast } = useToast();

  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      return saved ? { ...initialDraft, ...JSON.parse(saved) } : initialDraft;
    } catch {
      return initialDraft;
    }
  });
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);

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
  const categories = meta?.categories?.map(c => c.name) || [
    'Electronics',
    'Bag',
    'ID / Cards',
    'Keys',
    'Books',
    'Clothing',
    'Accessories',
    'Bottle',
    'Other'
  ];
  const colors = meta?.colors || [
    'Black',
    'White',
    'Blue',
    'Red',
    'Green',
    'Grey',
    'Brown',
    'Yellow',
    'Pink',
    'Silver',
    'Gold',
    'Multicolor'
  ];

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [draft]);

  const debouncedDraft = useDebounce(draft, 400);
  const { data: previewData, isFetching: previewLoading } = useQuery({
    queryKey: ['preview-matches', debouncedDraft],
    queryFn: () => itemsApi.previewMatches(debouncedDraft),
    enabled: Boolean(debouncedDraft.title || debouncedDraft.description || debouncedDraft.category)
  });

  const suggestions = previewData?.matches || [];

  function update(field, value) {
    setDraft(prev => ({ ...prev, [field]: value }));
  }

  function addPhotos(files) {
    setPhotos(prev => [...prev, ...files].slice(0, 4));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(draft).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
      });
      photos.forEach(file => fd.append('photos', file));
      const res = await itemsApi.create(fd);
      localStorage.removeItem(DRAFT_KEY);
      toast.success('Report published!');
      navigate(`/app/items/${res.item._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="NEW REPORT"
        title="Report an item"
        description="Complete in under 60 seconds. Live matches appear as you type."
      />

      <Stepper steps={STEPS} current={step} />

      <div
        style={{
          display: 'grid',
          gap: 'var(--space-6)',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          alignItems: 'start'
        }}
      >
        <Card>
          <form className="stack-md" onSubmit={handleSubmit}>
            {step === 0 && (
              <div className="stack-md">
                <h3>What are you reporting?</h3>
                <div className="grid-responsive">
                  {[
                    {
                      value: 'lost',
                      title: 'I lost something',
                      desc: 'Get notified when a matching found item is posted.'
                    },
                    {
                      value: 'found',
                      title: 'I found something',
                      desc: 'Help return it safely with a private ownership detail.'
                    }
                  ].map(opt => {
                    const active = draft.type === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => update('type', opt.value)}
                        className="ui-card ui-card--compact"
                        style={{
                          textAlign: 'left',
                          borderColor: active ? 'var(--color-primary)' : 'var(--color-border)',
                          background: active ? 'var(--color-primary-soft)' : 'var(--color-surface)'
                        }}
                      >
                        <div className="stack-xs">
                          <div className="row-between">
                            <Badge variant={opt.value}>{opt.value.toUpperCase()}</Badge>
                            {active && <Check size={16} color="var(--color-primary)" />}
                          </div>
                          <strong>{opt.title}</strong>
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
                    {categories.map(cat => (
                      <Button
                        key={cat}
                        size="sm"
                        variant={draft.category === cat ? 'primary' : 'secondary'}
                        onClick={() => update('category', cat)}
                      >
                        {cat}
                      </Button>
                    ))}
                  </div>
                </div>
                <Select
                  label="Primary color"
                  value={draft.color}
                  onChange={e => update('color', e.target.value)}
                  options={colors}
                />
                <Input
                  label="Brand (optional)"
                  placeholder="e.g. Apple, Sony, Wildcraft"
                  maxLength={60}
                  value={draft.brand}
                  onChange={e => update('brand', e.target.value)}
                />
              </div>
            )}

            {step === 2 && (
              <div className="stack-md">
                <Select
                  label="Campus zone"
                  value={draft.zone}
                  onChange={e => update('zone', e.target.value)}
                  options={zones}
                />
                <Input
                  label="Exact location note (optional)"
                  placeholder="e.g. 2nd floor reading table near window"
                  maxLength={160}
                  value={draft.exactLocationNote}
                  onChange={e => update('exactLocationNote', e.target.value)}
                />
                <div className="row-sm row-wrap">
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
                <div className="row-md row-wrap">
                  <Input
                    label="From date"
                    type="date"
                    value={draft.dateFrom}
                    onChange={e => update('dateFrom', e.target.value)}
                    required
                  />
                  <Input
                    label="To date"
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
                <Input
                  label="Description"
                  multiline
                  rows={4}
                  maxLength={700}
                  placeholder="Add stickers, scratches, contents, or other clues…"
                  value={draft.description}
                  onChange={e => update('description', e.target.value)}
                  required
                />

                {draft.type === 'found' && (
                  <Input
                    label="Private identifying detail (hidden from public)"
                    multiline
                    rows={2}
                    maxLength={500}
                    hint="Only visible to you and security desk to verify the real owner (e.g. lock screen photo or initials inside)."
                    value={draft.privateDetails}
                    onChange={e => update('privateDetails', e.target.value)}
                  />
                )}

                <Select
                  label="Preferred handover / contact"
                  value={draft.contactPreference}
                  onChange={e => update('contactPreference', e.target.value)}
                  options={['Email', 'Campus security desk', 'Class representative']}
                />

                <FileDropzone
                  multiple
                  onFiles={addPhotos}
                  label="Add up to 4 photos (optional)"
                  hint="EXIF location metadata is automatically stripped for privacy."
                />

                {photos.length > 0 && (
                  <div className="row-sm row-wrap">
                    {photos.map((file, i) => (
                      <div key={`${file.name}-${i}`} className="row-xs ui-badge ui-badge--neutral">
                        <span>{file.name}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => setPhotos(p => p.filter((_, idx) => idx !== i))}
                          style={{ background: 'none', border: 'none', padding: 2 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="row-between" style={{ marginTop: 'var(--space-2)' }}>
              <Button
                variant="secondary"
                disabled={step === 0}
                onClick={() => setStep(s => Math.max(0, s - 1))}
              >
                Back
              </Button>
              {step < STEPS.length - 1 ? (
                <Button onClick={() => setStep(s => Math.min(STEPS.length - 1, s + 1))}>
                  Next
                </Button>
              ) : (
                <Button type="submit" loading={busy}>
                  Publish report
                </Button>
              )}
            </div>
          </form>
        </Card>

        <Card>
          <div className="stack-md">
            <div className="row-between">
              <div className="row-xs">
                <Sparkles size={18} color="var(--color-primary)" />
                <h3>Possible matches</h3>
              </div>
              <Badge variant={previewLoading ? 'info' : 'neutral'}>
                {previewLoading ? 'Checking…' : `${suggestions.length} found`}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Updates live as you describe the item so you can check if it was already reported.
            </p>
            {suggestions.length ? (
              <div className="stack-sm">
                {suggestions.slice(0, 4).map(m => (
                  <div
                    key={m.item._id}
                    className="row-between"
                    style={{
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--color-surface-muted)'
                    }}
                  >
                    <div className="stack-xs" style={{ minWidth: 0 }}>
                      <strong className="text-sm">{m.item.title}</strong>
                      <span className="text-xs text-muted">
                        {m.item.zone} · {m.item.category}
                      </span>
                    </div>
                    <Badge variant="primary">{m.score}%</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="row-xs text-sm text-muted">
                <HelpCircle size={16} />
                <span>Fill in title, category, or zone to see live matches.</span>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
