import mongoose from 'mongoose';

const proofAnswerSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true, maxlength: 200 },
    answer: { type: String, required: true, trim: true, maxlength: 500 }
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'proof_submitted', 'approved', 'rejected', 'handed_over', 'cancelled'],
      default: 'pending',
      index: true
    },
    proofAnswers: { type: [proofAnswerSchema], default: [] },
    proofPhotos: {
      type: [
        {
          url: String,
          thumbUrl: String
        }
      ],
      default: []
    },
    note: { type: String, trim: true, maxlength: 500, default: '' },
    rejectionReason: { type: String, trim: true, maxlength: 300, default: '' },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    decidedAt: { type: Date, default: null },
    handoverCodeHash: { type: String, default: '', select: false },
    handoverCode: { type: String, default: '', select: false },
    handoverAt: { type: Date, default: null },
    escalated: { type: Boolean, default: false, index: true },
    escalatedAt: { type: Date, default: null },
    escalationReason: { type: String, trim: true, maxlength: 300, default: '' }
  },
  { timestamps: true }
);

claimSchema.index({ item: 1, claimant: 1 });

export default mongoose.model('Claim', claimSchema);
