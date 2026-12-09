import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
    score: { type: Number, required: true, index: true },
    label: { type: String, enum: ['Strong', 'Likely', 'Possible'], required: true },
    breakdown: {
      category: Number,
      color: Number,
      zone: Number,
      date: Number,
      description: Number
    },
    explanations: { type: [String], default: [] },
    status: {
      type: String,
      enum: ['new', 'seen', 'saved', 'dismissed', 'confirmed'],
      default: 'new',
      index: true
    }
  },
  { timestamps: true }
);

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });

export default mongoose.model('Match', matchSchema);
