import mongoose from 'mongoose';
import {
  CATEGORIES,
  COLORS,
  CONTACT_PREFERENCES,
  ITEM_STATUSES,
  ITEM_TYPES,
  ZONES
} from '../config/constants.js';

export { CATEGORIES, COLORS, ZONES, ITEM_STATUSES as STATUSES };

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ITEM_TYPES, required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true },
    color: { type: String, enum: COLORS, required: true },
    zone: { type: String, enum: ZONES, required: true },
    dateFrom: { type: Date, required: true },
    dateTo: { type: Date, required: true },
    title: { type: String, required: true, trim: true, maxlength: 70 },
    description: { type: String, required: true, trim: true, maxlength: 700 },
    contactPreference: { type: String, enum: CONTACT_PREFERENCES, default: 'Email' },
    photoUrl: { type: String, default: '' },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ITEM_STATUSES, default: 'open', index: true },
    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    claimedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

itemSchema.index({ status: 1, type: 1, category: 1, zone: 1 });

export default mongoose.model('Item', itemSchema);
