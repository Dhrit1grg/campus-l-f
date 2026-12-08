import mongoose from 'mongoose';

const zoneSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
    icon: { type: String, default: 'map-pin' },
    order: { type: Number, default: 0 },
    neighbors: { type: [String], default: [] },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('Zone', zoneSchema);
