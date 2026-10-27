import mongoose from 'mongoose';

export const CATEGORIES = ['Electronics', 'Bag', 'ID / Cards', 'Keys', 'Books', 'Clothing', 'Accessories', 'Bottle', 'Other'];
export const COLORS = ['Black', 'White', 'Blue', 'Red', 'Green', 'Grey', 'Brown', 'Yellow', 'Pink', 'Silver', 'Gold', 'Multicolor'];
export const ZONES = ['Main Gate', 'Admin Block', 'Academic Block', 'Library', 'Cafeteria', 'Sports Complex', 'Hostel A', 'Hostel B', 'Parking'];
export const STATUSES = ['open', 'claimed', 'verified', 'closed'];

const itemSchema = new mongoose.Schema({
  type: { type: String, enum: ['lost', 'found'], required: true, index: true },
  category: { type: String, enum: CATEGORIES, required: true },
  color: { type: String, enum: COLORS, required: true },
  zone: { type: String, enum: ZONES, required: true },
  dateFrom: { type: Date, required: true },
  dateTo: { type: Date, required: true },
  title: { type: String, required: true, trim: true, maxlength: 70 },
  description: { type: String, required: true, trim: true, maxlength: 700 },
  contactPreference: { type: String, enum: ['Email', 'Campus security desk', 'Class representative'], default: 'Email' },
  photoUrl: { type: String, default: '' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  status: { type: String, enum: STATUSES, default: 'open', index: true },
  claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  claimedAt: { type: Date, default: null },
  verifiedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null }
}, { timestamps: true });

itemSchema.index({ status: 1, type: 1, category: 1, zone: 1 });

export default mongoose.model('Item', itemSchema);
