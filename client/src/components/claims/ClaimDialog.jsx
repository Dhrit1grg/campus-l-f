import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { claimsApi } from '../../api/claims.js';
import { metaApi } from '../../api/items.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, FileDropzone, Input, Modal, Stepper } from '../ui/index.js';

export function ClaimDialog({ item, open, onClose }) {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: meta } = useQuery({ queryKey: ['meta'], queryFn: metaApi.get });

  const questions = meta?.proofTemplates?.[item?.category] || [
    'Describe a unique mark or detail only the owner would know.'
  ];

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(() => questions.map(q => ({ question: q, answer: '' })));
  const [note, setNote] = useState('');
  const [proofPhotos, setProofPhotos] = useState([]);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('note', note);
      const validAnswers = answers.filter(a => a.answer.trim());
      fd.append('proofAnswers', JSON.stringify(validAnswers));
      proofPhotos.slice(0, 2).forEach(f => fd.append('proofPhotos', f));
      const res = await claimsApi.create(item._id, fd);
      toast.success('Claim submitted! The finder will review your proof.');
      onClose?.();
      navigate(`/app/claims/${res.claim._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Claim “${item?.title}”`}>
      <div className="stack-md">
        <Stepper steps={['Confirm', 'Prove ownership', 'Submit']} current={step} />

        {step === 0 && (
          <div className="stack-sm">
            <div className="row-xs text-sm" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
              <ShieldCheck size={18} />
              <span>Ownership verification</span>
            </div>
            <p className="text-sm text-muted">
              To prevent false claims, you’ll answer a couple of quick questions that only the real
              owner would know. Your answers are only visible to the finder and campus security.
            </p>
            <div className="row-between" style={{ marginTop: 'var(--space-2)' }}>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={() => setStep(1)}>Continue</Button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="stack-md">
            {questions.map((q, idx) => (
              <Input
                key={q}
                label={q}
                value={answers[idx]?.answer || ''}
                onChange={e =>
                  setAnswers(prev => {
                    const copy = [...prev];
                    copy[idx] = { question: q, answer: e.target.value };
                    return copy;
                  })
                }
                placeholder="Your answer…"
              />
            ))}
            <Input
              label="Additional note (optional)"
              multiline
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
            />
            <FileDropzone
              multiple
              onFiles={files => setProofPhotos(files.slice(0, 2))}
              label="Optional proof photo (receipt, old photo)"
            />
            <div className="row-between">
              <Button variant="secondary" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button onClick={() => setStep(2)}>Review</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="stack-md">
            <p className="text-sm text-muted">
              Ready to submit your claim for <strong>{item?.title}</strong>? Once approved, you’ll
              receive a 6-digit handover code.
            </p>
            <div className="row-between">
              <Button variant="secondary" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button loading={busy} onClick={handleSubmit}>
                Submit claim
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
