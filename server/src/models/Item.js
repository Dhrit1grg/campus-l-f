import mongoose from 'mongoose';
import {
  CATEGORIES,
  COLORS,
  CONTACT_PREFERENCES,
  ITEM_EXPIRY_DAYS,
  ITEM_STATUSES,
  ITEM_TYPES,
  ZONES
} from '../config/constants.js';

export { CATEGORIES, COLORS, ZONES, ITEM_STATUSES as STATUSES };

const photoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    thumbUrl: { type: String, required: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 }
  },
  { _id: false }
);

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ITEM_TYPES, required: true, index: true },
    category: { type: String, enum: CATEGORIES, required: true },
    color: { type: String, enum: COLORS, required: true },
    brand: { type: String, trim: true, maxlength: 60, default: '' },
    zone: { type: String, enum: ZONES, required: true },
    exactLocationNote: { type: String, trim: true, maxlength: 160, default: '' },
    dateFrom: { type: Date, required: true },
    dateTo: { type: Date, required: true },
    title: { type: String, required: true, trim: true, maxlength: 70 },
    description: { type: String, required: true, trim: true, maxlength: 700 },
    privateDetails: { type: String, trim: true, maxlength: 500, default: '', select: false },
    contactPreference: { type: String, enum: CONTACT_PREFERENCES, default: 'Email' },
    photoUrl: { type: String, default: '' },
    photos: { type: [photoSchema], default: [] },
    custody: {
      state: {
        type: String,
        enum: ['with_finder', 'at_security_desk', 'returned'],
        default: 'with_finder'
      },
      location: { type: String, default: '', maxlength: 100 },
      tagNumber: { type: String, default: '', maxlength: 40 },
      notes: { type: String, default: '', maxlength: 400 },
      receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      receivedAt: { type: Date, default: null }
    },
    tags: { type: [String], default: [] },
    viewCount: { type: Number, default: 0 },
    flaggedCount: { type: Number, default: 0 },
    expiryRemindedAt: { type: Date, default: null },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + ITEM_EXPIRY_DAYS * 86400000)
    },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: ITEM_STATUSES, default: 'open', index: true },
    activeClaim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', default: null },
    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    claimedAt: { type: Date, default: null },
    verifiedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

itemSchema.index({ status: 1, type: 1, category: 1, zone: 1 });
itemSchema.index({ status: 1, type: 1, createdAt: -1 });
itemSchema.index({ title: 'text', description: 'text', brand: 'text', tags: 'text' });

export default mongoose.model('Item', itemSchema);
