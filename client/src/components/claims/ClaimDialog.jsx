import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, ShieldCheck } from 'lucide-react';
import { claimsApi } from '../../api/claims.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Button, FileDropzone, Input, Modal, Stepper } from '../ui/index.js';

export function ClaimDialog({ item, open, onClose }) {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [note, setNote] = useState('');
  const [proofPhotos, setProofPhotos] = useState([]);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('note', note.trim());
      fd.append('proofAnswers', JSON.stringify([]));
      proofPhotos.slice(0, 2).forEach(f => fd.append('proofPhotos', f));
      const res = await claimsApi.create(item._id, fd);
      toast.success('Claim opened! You can now chat live with the finder and security.');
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
        <Stepper steps={['Overview', 'Details & Chat']} current={step} />

        {step === 0 && (
          <div className="stack-sm">
            <div className="row-xs text-sm" style={{ color: 'var(--brand)', fontWeight: 600 }}>
              <ShieldCheck size={18} />
              <span>Verify directly in live chat</span>
            </div>
            <p className="text-sm text-muted">
              Submitting a claim opens a private real-time chat with the finder, campus security,
              and admins so they can ask item-specific questions and verify you are the real owner.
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
            <Input
              label="Why do you think this is yours? (optional)"
              multiline
              rows={3}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Mention a unique scratch, sticker, engraving, case, serial number, or where/when you lost it…"
            />
            <FileDropzone
              multiple
              onFiles={files => setProofPhotos(files.slice(0, 2))}
              label="Optional proof photo (receipt, box, or earlier photo)"
            />
            <div className="row-between">
              <Button variant="secondary" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button loading={busy} onClick={handleSubmit}>
                <MessageSquare size={16} /> Open claim chat
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
