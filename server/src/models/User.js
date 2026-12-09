import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'security', 'admin'], default: 'user', index: true },
    emailVerified: { type: Boolean, default: true },
    avatarUrl: { type: String, default: '' },
    phone: { type: String, default: '', trim: true, maxlength: 24, select: false },
    department: { type: String, default: '', trim: true, maxlength: 80 },
    notificationPrefs: {
      email: { type: Boolean, default: true },
      inApp: { type: Boolean, default: true },
      digest: { type: Boolean, default: false }
    },
    status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
    savedItems: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Item' }], default: [] },
    savedAlerts: {
      type: [
        {
          query: { type: String, trim: true, maxlength: 80, default: '' },
          type: { type: String, enum: ['all', 'lost', 'found'], default: 'all' },
          category: { type: String, trim: true, default: 'all' },
          zone: { type: String, trim: true, default: 'all' },
          createdAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    lastLoginAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
    refreshTokens: { type: [refreshTokenSchema], default: [], select: false },
    usedResetJtis: { type: [String], default: [], select: false }
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
